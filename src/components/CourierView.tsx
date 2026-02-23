import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import { Donation, User } from "../types";

// Fix for default marker icon in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface CourierViewProps {
  donations: Donation[];
  token: string;
  user: User;
}

export default function CourierView({ donations, token, user }: CourierViewProps) {
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null);

  const availablePickups = donations.filter((d) => d.status === "Claimed" && !d.courierAssigned);
  const inTransit = donations.filter((d) => d.status === "Claimed" && d.courierAssigned === user.name);
  const completed = donations.filter((d) => d.status === "Picked Up" && d.courierAssigned === user.name);

  const handleAcceptRoute = async (id: string) => {
    try {
      await fetch(`/api/donations/${id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          courierAssigned: user.name,
        }),
      });
    } catch (error) {
      console.error("Failed to accept route", error);
    }
  };

  const handleMarkPickedUp = async (id: string) => {
    try {
      await fetch(`/api/donations/${id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          status: "Picked Up",
        }),
      });
    } catch (error) {
      console.error("Failed to mark as picked up", error);
    }
  };

  const handleViewRoute = (donation: Donation) => {
    setSelectedDonation(donation);
  };

  const handleCloseMap = () => {
    setSelectedDonation(null);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography variant="h6" color="secondary">
        Kanban Board: Courier Dashboard
      </Typography>

      <Grid container spacing={3}>
        {/* Column 1: Available Pickups */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2, bgcolor: "grey.100", height: "100%", borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, color: "secondary.main" }}>
              Available Pickups ({availablePickups.length})
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {availablePickups.map((d) => (
                <Card key={d.id} sx={{ bgcolor: "white" }}>
                  <CardContent>
                    <Typography variant="subtitle2" fontWeight="bold">
                      {d.donorName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Drop: {d.claimedBy}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      <strong>Quantity:</strong> {d.quantity} meals
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Button
                        variant="contained"
                        color="primary"
                        fullWidth
                        onClick={() => handleAcceptRoute(d.id)}
                      >
                        Accept Route
                      </Button>
                      <Button
                        variant="outlined"
                        color="secondary"
                        onClick={() => handleViewRoute(d)}
                      >
                        Map
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              ))}
              {availablePickups.length === 0 && (
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  No available pickups.
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Column 2: In Transit */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2, bgcolor: "grey.100", height: "100%", borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, color: "warning.main" }}>
              In Transit ({inTransit.length})
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {inTransit.map((d) => (
                <Card key={d.id} sx={{ bgcolor: "white", borderLeft: "4px solid orange" }}>
                  <CardContent>
                    <Typography variant="subtitle2" fontWeight="bold">
                      {d.donorName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Drop: {d.claimedBy}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      <strong>Quantity:</strong> {d.quantity} meals
                    </Typography>
                    <Box sx={{ p: 1, bgcolor: "grey.200", borderRadius: 1, mb: 2 }}>
                      <Typography variant="caption" color="text.secondary">
                        Route: Pickup at {d.donorName} → Drop at {d.claimedBy}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
                      <Button
                        variant="contained"
                        color="warning"
                        fullWidth
                        onClick={() => handleMarkPickedUp(d.id)}
                      >
                        Mark as Picked Up
                      </Button>
                      <Button
                        variant="outlined"
                        color="secondary"
                        onClick={() => handleViewRoute(d)}
                      >
                        Map
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              ))}
              {inTransit.length === 0 && (
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  No active routes.
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Column 3: Completed */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2, bgcolor: "grey.100", height: "100%", borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, color: "success.main" }}>
              Completed ({completed.length})
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {completed.map((d) => (
                <Card key={d.id} sx={{ bgcolor: "white", borderLeft: "4px solid green" }}>
                  <CardContent>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                      <Typography variant="subtitle2" fontWeight="bold">
                        {d.donorName}
                      </Typography>
                      <Chip label="Done" color="success" size="small" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Drop: {d.claimedBy}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Quantity:</strong> {d.quantity} meals
                    </Typography>
                  </CardContent>
                </Card>
              ))}
              {completed.length === 0 && (
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  No completed routes yet.
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Map Dialog */}
      <Dialog open={!!selectedDonation} onClose={handleCloseMap} maxWidth="md" fullWidth>
        <DialogTitle>Route Map</DialogTitle>
        <DialogContent dividers sx={{ p: 0, height: 400 }}>
          {selectedDonation && selectedDonation.pickupCoordinates ? (
            <MapContainer
              center={selectedDonation.pickupCoordinates}
              zoom={13}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <Marker position={selectedDonation.pickupCoordinates}>
                <Popup>Pickup: {selectedDonation.donorName}</Popup>
              </Marker>
              {selectedDonation.dropoffCoordinates && (
                <>
                  <Marker position={selectedDonation.dropoffCoordinates}>
                    <Popup>Dropoff: {selectedDonation.claimedBy}</Popup>
                  </Marker>
                  <Polyline
                    positions={[selectedDonation.pickupCoordinates, selectedDonation.dropoffCoordinates]}
                    color="blue"
                    weight={4}
                    opacity={0.7}
                  />
                </>
              )}
            </MapContainer>
          ) : (
            <Box sx={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center" }}>
              <Typography color="text.secondary">Coordinates not available for this route.</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseMap}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
