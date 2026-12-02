
export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";

    if (!prompt) {
      return Response.json({ error: "لطفاً پیام خود را وارد کنید." }, { status: 400 });
    }

    if (prompt.length > 8000) {
      return Response.json({ error: "متن پیام بیش از حد طولانی است." }, { status: 413 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "کلید API در تنظیمات سرور ثبت نشده است." },
        { status: 503 }
      );
    }

    const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: "You are NEXO AI, a helpful creative assistant. Reply in the user's language, preferably Persian."
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.7
      }),
      cache: "no-store"
    });

    const result = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      console.error("AI provider error:", upstream.status);
      return Response.json(
        { error: "سرویس هوش مصنوعی پاسخ نداد. تنظیمات API را بررسی کنید." },
        { status: 502 }
      );
    }

    const answer = result?.choices?.[0]?.message?.content;

    if (typeof answer !== "string" || !answer.trim()) {
      return Response.json({ error: "پاسخ معتبری دریافت نشد." }, { status: 502 });
    }

    return Response.json({ answer: answer.trim() });
  } catch (error) {
    console.error("NEXO chat route error:", error);
    return Response.json({ error: "در پردازش پیام خطایی رخ داد." }, { status: 500 });
  }
}
