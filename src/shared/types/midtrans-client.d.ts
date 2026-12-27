declare module "midtrans-client" {
  export interface MidtransClientConfig {
    isProduction: boolean;
    serverKey: string;
    clientKey?: string;
  }

  export interface SnapTransactionResponse {
    token: string;
    redirect_url: string;
  }

  export class Snap {
    constructor(config: MidtransClientConfig);
    createTransaction(
      parameter: Record<string, unknown>
    ): Promise<SnapTransactionResponse>;
    createTransactionToken(parameter: Record<string, unknown>): Promise<string>;
    createTransactionRedirectUrl(
      parameter: Record<string, unknown>
    ): Promise<string>;
    transaction: {
      status(orderId: string): Promise<Record<string, unknown>>;
      cancel(orderId: string): Promise<Record<string, unknown>>;
      expire(orderId: string): Promise<Record<string, unknown>>;
    };
  }

  export class CoreApi {
    constructor(config: MidtransClientConfig);
    charge(parameter: Record<string, unknown>): Promise<Record<string, unknown>>;
    transaction: {
      status(orderId: string): Promise<Record<string, unknown>>;
      notification(
        notificationBody: Record<string, unknown>
      ): Promise<Record<string, unknown>>;
    };
  }
}
