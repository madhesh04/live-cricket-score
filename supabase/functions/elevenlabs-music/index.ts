import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");

    if (!ELEVENLABS_API_KEY) {
      console.error("ELEVENLABS_API_KEY is not configured");
      throw new Error("ElevenLabs API key not configured");
    }

    console.log("Fetching history to find 'application break' audio...");

    // First, get the history list to find the "application break" audio
    const historyResponse = await fetch(
      "https://api.elevenlabs.io/v1/history?page_size=100",
      {
        method: "GET",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
        },
      }
    );

    if (!historyResponse.ok) {
      const errorText = await historyResponse.text();
      console.error("ElevenLabs History API error:", historyResponse.status, errorText);
      throw new Error(`ElevenLabs History API error: ${historyResponse.status}`);
    }

    const historyData = await historyResponse.json();
    console.log(`Found ${historyData.history?.length || 0} history items`);

    // Find the "application break" item - search by text/name containing "application break"
    const breakAudioItem = historyData.history?.find((item: any) => {
      const text = (item.text || "").toLowerCase();
      const voiceName = (item.voice_name || "").toLowerCase();
      return text.includes("application break") || 
             text.includes("break") ||
             voiceName.includes("application break");
    });

    if (!breakAudioItem) {
      console.error("Could not find 'application break' audio in history");
      console.log("Available items:", historyData.history?.map((item: any) => ({ 
        id: item.history_item_id, 
        text: item.text?.substring(0, 50),
        voice_name: item.voice_name 
      })));
      throw new Error("Could not find 'application break' audio in ElevenLabs history");
    }

    console.log(`Found break audio: ${breakAudioItem.history_item_id}`);

    // Fetch the actual audio file
    const audioResponse = await fetch(
      `https://api.elevenlabs.io/v1/history/${breakAudioItem.history_item_id}/audio`,
      {
        method: "GET",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
        },
      }
    );

    if (!audioResponse.ok) {
      const errorText = await audioResponse.text();
      console.error("ElevenLabs Audio API error:", audioResponse.status, errorText);
      throw new Error(`ElevenLabs Audio API error: ${audioResponse.status}`);
    }

    const audioBuffer = await audioResponse.arrayBuffer();
    console.log(`Retrieved audio successfully, size: ${audioBuffer.byteLength} bytes`);

    return new Response(audioBuffer, {
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Failed to fetch music";
    console.error("Error fetching music:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
