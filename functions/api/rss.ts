export const onRequestGet: any = async (context: any) => {
    const { request } = context;
    const url = new URL(request.url);
    const feedUrl = url.searchParams.get('url');

    if (!feedUrl) {
        return new Response(JSON.stringify({ error: 'Missing url parameter' }), { status: 400 });
    }

    try {
        const response = await fetch(feedUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        if (!response.ok) {
            return new Response(`Failed to fetch ${feedUrl}: ${response.status} ${response.statusText}`, { status: response.status });
        }

        const text = await response.text();

        return new Response(text, {
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Access-Control-Allow-Origin': '*'
            }
        });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
};
