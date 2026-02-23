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
  Grid,
  Chip,
  Divider,
} from "@mui/material";
import { Donation, User } from "../types";

interface DonorViewProps {
  donations: Donation[];
  token: string;
  user: User;
}

export default function DonorView({ donations, token, user }: DonorViewProps) {
  const [foodType, setFoodType] = useState<"Perishable" | "Non-Perishable">("Perishable");
  const [quantity, setQuantity] = useState("");
  const [expiryTime, setExpiryTime] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quantity || !expiryTime || !pickupAddress) return;

    try {
      await fetch("/api/donations", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          foodType,
          quantity,
          expiryTime,
          pickupAddress,
        }),
      });
      // Reset form
      setQuantity("");
      setExpiryTime("");
      setPickupAddress("");
    } catch (error) {
      console.error("Failed to post donation", error);
    }
  };

  const myDonations = donations.filter((d) => d.donorId === user.id);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "default";
      case "Claimed":
        return "warning";
      case "Picked Up":
        return "success";
      default:
        return "default";
    }
  };

  const totalMeals = myDonations.reduce((sum, d) => sum + parseInt(d.quantity || "0", 10), 0);
  const taxDeduction = totalMeals * 50;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Section 1: Post Surplus Food Form */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom color="secondary">
            Post Surplus Food
          </Typography>
          <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Food Type</InputLabel>
              <Select
                value={foodType}
                label="Food Type"
                onChange={(e) => setFoodType(e.target.value as any)}
              >
                <MenuItem value="Perishable">Perishable</MenuItem>
                <MenuItem value="Non-Perishable">Non-Perishable</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Quantity (Meals/Items)"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Expiry/Pickup Deadline"
              type="time"
              value={expiryTime}
              onChange={(e) => setExpiryTime(e.target.value)}
              InputLabelProps={{ shrink: true }}
              required
              fullWidth
            />
            <TextField
              label="Pickup Address"
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              required
              fullWidth
            />
            <Button type="submit" variant="contained" color="primary" size="large">
              Post Donation
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Section 3: Impact Widget */}
      <Card sx={{ bgcolor: "primary.main", color: "white" }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Your Impact This Month
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6 }}>
              <Typography variant="h4" fontWeight="bold">{totalMeals}</Typography>
              <Typography variant="body2">Total Meals Rescued</Typography>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="h4" fontWeight="bold">₹{taxDeduction.toLocaleString()}</Typography>
              <Typography variant="body2">Est. Tax Deduction Value</Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Section 2: My Active Donations */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom color="secondary">
            My Active Donations
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2 }}>
            {myDonations.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No active donations found.</Typography>
            ) : (
              myDonations.map((donation) => (
                <Box key={donation.id}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      {donation.foodType} - {donation.quantity} meals
                    </Typography>
                    <Chip label={donation.status} color={getStatusColor(donation.status) as any} size="small" />
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Pickup: {donation.pickupAddress} | Deadline: {donation.expiryTime}
                  </Typography>
                  <Divider sx={{ mt: 2 }} />
                </Box>
              ))
            )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
