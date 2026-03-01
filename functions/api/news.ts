
export const onRequestGet: any = async (context: any) => {
    const { request, env } = context;
    const url = new URL(request.url);
    const dateKey = url.searchParams.get('date');

    if (!dateKey) {
        return new Response(JSON.stringify({ error: "Missing date parameter" }), { status: 400 });
    }

    try {
        const result: any = await env.DB.prepare(
            "SELECT content FROM daily_news WHERE date_key = ?"
        ).bind(dateKey).first();

        if (!result) {
            return new Response(JSON.stringify({ error: "No data found for this date" }), { status: 404 });
        }

        return new Response(result.content, {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
};

export const onRequestPost: any = async (context: any) => {
    const { request, env } = context;

    try {
        const { dateKey, content } = await request.json();

        if (!dateKey || !content) {
            return new Response(JSON.stringify({ error: "Missing dateKey or content" }), { status: 400 });
        }

        await env.DB.prepare(
            "INSERT OR REPLACE INTO daily_news (date_key, content) VALUES (?, ?)"
        ).bind(dateKey, JSON.stringify(content)).run();

        return new Response(JSON.stringify({ success: true }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
};
