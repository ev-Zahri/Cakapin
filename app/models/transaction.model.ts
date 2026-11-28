export type PaymentTransaction = {
  id: string;
  orderId: string;
  grossAmount: number;
  packageName?: string;
  gems: number;
  uid: string;
  transactionStatus: "settlement" | "pending" | "cancel" | "expire" | string;
  paymentType?: string;
  createdAt?: number;
};
