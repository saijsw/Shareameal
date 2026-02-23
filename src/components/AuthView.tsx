import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tabs,
  Tab,
} from "@mui/material";
import { User } from "../types";

interface AuthViewProps {
  onLogin: (token: string, user: User) => void;
}

export default function AuthView({ onLogin }: AuthViewProps) {
  const [tab, setTab] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"Donor" | "Recipient" | "Courier">("Donor");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const endpoint = tab === 0 ? "/api/auth/login" : "/api/auth/signup";
    const body = tab === 0 ? { email, password } : { name, email, password, role };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      onLogin(data.token, data.user);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
      <Card sx={{ maxWidth: 400, width: "100%" }}>
        <Tabs value={tab} onChange={(_, newValue) => setTab(newValue)} variant="fullWidth">
          <Tab label="Login" />
          <Tab label="Sign Up" />
        </Tabs>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2 }}>
            {tab === 1 && (
              <>
                <TextField
                  label="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  fullWidth
                />
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select
                    value={role}
                    label="Role"
                    onChange={(e) => setRole(e.target.value as any)}
                  >
                    <MenuItem value="Donor">Donor (Restaurant/Store)</MenuItem>
                    <MenuItem value="Recipient">Recipient (NGO/Shelter)</MenuItem>
                    <MenuItem value="Courier">Courier (Volunteer)</MenuItem>
                  </Select>
                </FormControl>
              </>
            )}
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
            />
            {error && (
              <Typography color="error" variant="body2">
                {error}
              </Typography>
            )}
            <Button type="submit" variant="contained" color="primary" size="large" fullWidth>
              {tab === 0 ? "Login" : "Sign Up"}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
