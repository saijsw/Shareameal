export interface User {
  id: string;
  name: string;
  email: string;
  role: "Donor" | "Recipient" | "Courier";
}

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
  createdAt: string; // ISO string from backend
}
