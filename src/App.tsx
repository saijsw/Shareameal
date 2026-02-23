/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  ThemeProvider,
  CssBaseline,
  Snackbar,
  Alert,
  Chip,
} from "@mui/material";
import { io } from "socket.io-client";
import { theme } from "./theme";
import DonorView from "./components/DonorView";
import RecipientView from "./components/RecipientView";
import CourierView from "./components/CourierView";
import AuthView from "./components/AuthView";
import { Donation, User } from "./types";

// Connect to the same origin
const socket = io();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [donations, setDonations] = useState<Donation[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => {
          if (!res.ok) throw new Error("Invalid token");
          return res.json();
        })
        .then((data) => setUser(data))
        .catch(() => {
          localStorage.removeItem("token");
          setToken(null);
          setUser(null);
        });
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    // Initial fetch
    fetch("/api/donations", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setDonations(data))
      .catch((err) => console.error("Failed to fetch donations", err));

    // Listen for real-time updates
    socket.on("donations_updated", (updatedDonations: Donation[]) => {
      setDonations(updatedDonations);
      setToastMessage("Data updated in real-time!");
    });

    return () => {
      socket.off("donations_updated");
    };
  }, [token]);

  const handleLogin = (newToken: string, newUser: User) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  const handleCloseToast = () => {
    setToastMessage(null);
  };

  if (!token || !user) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppBar position="static" color="primary" elevation={0}>
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: "bold" }}>
              SharePlate
            </Typography>
          </Toolbar>
        </AppBar>
        <Container maxWidth="sm">
          <AuthView onLogin={handleLogin} />
        </Container>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ flexGrow: 1, minHeight: "100vh", bgcolor: "background.default" }}>
        <AppBar position="static" color="primary" elevation={0}>
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: "bold" }}>
              SharePlate
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Chip label={`${user.name} (${user.role})`} color="secondary" />
              <Button color="inherit" onClick={handleLogout}>
                Logout
              </Button>
            </Box>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          {user.role === "Donor" && <DonorView donations={donations} token={token} user={user} />}
          {user.role === "Recipient" && <RecipientView donations={donations} token={token} user={user} />}
          {user.role === "Courier" && <CourierView donations={donations} token={token} user={user} />}
        </Container>

        <Snackbar
          open={!!toastMessage}
          autoHideDuration={3000}
          onClose={handleCloseToast}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert onClose={handleCloseToast} severity="info" sx={{ width: "100%" }}>
            {toastMessage}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}
