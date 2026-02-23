import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { Server } from "socket.io";
import { v4 as uuidv4 } from "uuid";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-for-shareplate-dev";

// User Schema
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "Donor" | "Recipient" | "Courier";
}

let users: User[] = [];

// Donation Schema
export interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  foodType: "Perishable" | "Non-Perishable";
  quantity: string;
  expiryTime: string;
  pickupAddress: string;
  pickupCoordinates?: [number, number];
  status: "Pending" | "Claimed" | "Picked Up";
  claimedBy: string | null;
  dropoffCoordinates?: [number, number];
  courierAssigned: string | null;
  createdAt: Date;
}

// In-memory array
let donations: Donation[] = [];

const generateRandomCoordinates = (): [number, number] => {
  // SF base coordinates
  const baseLat = 37.7749;
  const baseLng = -122.4194;
  return [
    baseLat + (Math.random() - 0.5) * 0.05,
    baseLng + (Math.random() - 0.5) * 0.05,
  ];
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  // Auth middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // Auth endpoints
  app.post("/api/auth/signup", async (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (users.find((u) => u.email === email)) {
      return res.status(400).json({ error: "Email already exists" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const newUser: User = {
      id: uuidv4(),
      name,
      email,
      passwordHash,
      role,
    };
    users.push(newUser);
    const token = jwt.sign({ id: newUser.id, name: newUser.name, role: newUser.role }, JWT_SECRET, { expiresIn: "24h" });
    res.status(201).json({ token, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role } });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user = users.find((u) => u.email === email);
    if (!user) {
      return res.status(400).json({ error: "Invalid credentials" });
    }
    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(400).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: "24h" });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res: any) => {
    const user = users.find((u) => u.id === req.user.id);
    if (!user) return res.sendStatus(404);
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  });

  // REST endpoints
  app.get("/api/donations", authenticateToken, (req, res) => {
    res.json(donations);
  });

  app.post("/api/donations", authenticateToken, (req: any, res: any) => {
    if (req.user.role !== "Donor") {
      return res.status(403).json({ error: "Only donors can post donations" });
    }
    const newDonation: Donation = {
      id: uuidv4(),
      donorId: req.user.id,
      donorName: req.user.name,
      ...req.body,
      pickupCoordinates: generateRandomCoordinates(),
      status: "Pending",
      claimedBy: null,
      courierAssigned: null,
      createdAt: new Date(),
    };
    donations.unshift(newDonation); // Add to beginning
    io.emit("donations_updated", donations);
    res.status(201).json(newDonation);
  });

  app.patch("/api/donations/:id", authenticateToken, (req: any, res: any) => {
    const { id } = req.params;
    const updates = req.body;
    
    const index = donations.findIndex((d) => d.id === id);
    if (index !== -1) {
      // Basic RBAC for updates
      if (req.user.role === "Recipient" && updates.status === "Claimed") {
        updates.claimedBy = req.user.name;
        updates.dropoffCoordinates = generateRandomCoordinates();
      } else if (req.user.role === "Courier" && updates.courierAssigned !== undefined) {
        updates.courierAssigned = req.user.name;
      }
      
      donations[index] = { ...donations[index], ...updates };
      io.emit("donations_updated", donations);
      res.json(donations[index]);
    } else {
      res.status(404).json({ error: "Donation not found" });
    }
  });

  // Socket.io connection
  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    // Send initial state
    socket.emit("donations_updated", donations);

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static("dist"));
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
