// Server callers supply the API key. No SMTP credentials; never called from client components.
export class EmailDeliveryError extends Error {
  constructor(
    public retryable: boolean,
    public uncertain: boolean,
  ) {
    super('Email provider did not confirm acceptance.');
  }
}
export type EmailPayload = {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html: string;
};
export async function sendEmail(
  payload: EmailPayload,
  key: string,
  idempotencyKey: string,
  transport: typeof fetch = fetch,
) {
  let response: Response;
  try {
    response = await transport('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new EmailDeliveryError(true, true);
  }
  if (!response.ok)
    throw new EmailDeliveryError(
      response.status === 429 || response.status >= 500,
      response.status >= 500,
    );
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new EmailDeliveryError(true, true);
  }
  if (!result || typeof result !== 'object' || !('id' in result) || typeof result.id !== 'string')
    throw new EmailDeliveryError(true, true);
  return result.id;
}
