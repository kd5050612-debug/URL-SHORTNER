import { EmailTemplate } from "@/components/email-template";
import { config } from "@/data/config";
import { Resend } from "resend";
import { z } from "zod";

type ResendEmailPayload = Parameters<Resend["emails"]["send"]>[0] & {
  reply_to?: string | string[];
};

// Avoid constructing Resend at module load to prevent build-time crashes when
// RESEND_API_KEY is not provided in the environment.
export const dynamic = "force-dynamic";

const Email = z.object({
  fullName: z.string().min(2, "Full name is invalid!"),
  email: z.string().email({ message: "Email is invalid!" }),
  message: z.string().min(10, "Message is too short!"),
});
export async function POST(req: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Missing RESEND_API_KEY environment variable" },
        { status: 500 }
      );
    }
    const resend = new Resend(apiKey);
    const body = await req.json();
    console.log(body);
    const {
      success: zodSuccess,
      data: zodData,
      error: zodError,
    } = Email.safeParse(body);
    if (!zodSuccess)
      return Response.json({ error: zodError?.message }, { status: 400 });

    const emailPayload: ResendEmailPayload = {
      from: "Portfolio <onboarding@resend.dev>",
      to: [config.email],
      subject: "Contact me from portfolio",
      // Ensure replies go to the sender
      reply_to: zodData.email,
      react: EmailTemplate({
        fullName: zodData.fullName,
        email: zodData.email,
        message: zodData.message,
      }),
    };

    const { data: resendData, error: resendError } = await resend.emails.send(
      emailPayload
    );

    if (resendError) {
      return Response.json({ resendError }, { status: 500 });
    }

    return Response.json(resendData);
  } catch (error) {
    return Response.json({ error }, { status: 500 });
  }
}
