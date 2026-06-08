const CHANNEL = { mtn: "mtn-gh", vodafone: "vodafone-gh", airteltigo: "tigo-gh" };

const authHeader = () => {
  const encoded = Buffer.from(
    `${process.env.HUBTEL_CLIENT_ID}:${process.env.HUBTEL_CLIENT_SECRET}`
  ).toString("base64");
  return `Basic ${encoded}`;
};

const initiateMoMoCollection = async ({ customerPhone, network, amount, reference, description }) => {
  const channel = CHANNEL[network];
  if (!channel) throw new Error(`Unsupported network: ${network}`);

  const callbackUrl = `${process.env.CALLBACK_URL}/api/payments/callback`;

  const res = await fetch(
    `https://api.hubtel.com/v1/merchantaccount/merchants/${process.env.HUBTEL_MERCHANT_ID}/receive/mobilemoney`,
    {
      method: "POST",
      headers: { Authorization: authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Passenger",
        customerMsisdn: customerPhone,
        channel,
        amount: parseFloat(amount),
        primaryCallbackUrl: callbackUrl,
        description: description || "Troski fare payment",
        clientReference: reference,
      }),
    }
  );

  const data = await res.json();

  if (!res.ok || (data.ResponseCode && data.ResponseCode !== "0000")) {
    throw new Error(data.ResponseDescription || data.message || "Hubtel API error");
  }

  return data;
};

module.exports = { initiateMoMoCollection };
