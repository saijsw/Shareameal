import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Switch,
  FormControlLabel,
  Grid,
  Chip,
} from "@mui/material";
import { Donation, User } from "../types";

interface RecipientViewProps {
  donations: Donation[];
  token: string;
  user: User;
}

export default function RecipientView({ donations, token, user }: RecipientViewProps) {
  const [accepting, setAccepting] = useState(true);

  const pendingDonations = donations.filter((d) => d.status === "Pending");

  const handleClaim = async (id: string) => {
    try {
      await fetch(`/api/donations/${id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          status: "Claimed",
        }),
      });
    } catch (error) {
      console.error("Failed to claim donation", error);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Card sx={{ bgcolor: "secondary.main", color: "white" }}>
        <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h6">Accepting Deliveries</Typography>
          <FormControlLabel
            control={<Switch checked={accepting} onChange={(e) => setAccepting(e.target.checked)} color="primary" />}
            label={accepting ? "ON" : "OFF"}
            labelPlacement="start"
          />
        </CardContent>
      </Card>

      <Typography variant="h6" color="secondary" sx={{ mt: 2 }}>
        Live Feed: Pending Donations
      </Typography>

      {pendingDonations.length === 0 ? (
        <Typography variant="body1" color="text.secondary">
          No pending donations available at the moment.
        </Typography>
      ) : (
        <Grid container spacing={3}>
          {pendingDonations.map((donation) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={donation.id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                    <Typography variant="h6" fontWeight="bold">
                      {donation.donorName}
                    </Typography>
                    <Chip label={donation.foodType} size="small" color="primary" variant="outlined" />
                  </Box>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Quantity:</strong> {donation.quantity} meals
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Pickup:</strong> {donation.pickupAddress}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    <strong>Expiry:</strong> {donation.expiryTime}
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    onClick={() => handleClaim(donation.id)}
                    disabled={!accepting}
                  >
                    Claim Food
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
