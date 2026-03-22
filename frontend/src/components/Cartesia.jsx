import { CartesiaClient } from "@cartesia/cartesia-js";

const cartesia = new CartesiaClient({
    apiKey: import.meta.env.VITE_CARTESIA_API_KEY
});

let audioContext = null;
let isPlaying = false;
let nextStartTime = 0;
let isFirstChunk = true;

const initAudioContext = async () => {
    if (!audioContext) {
        audioContext = new AudioContext();
        if (audioContext.state === 'suspended') {
            await audioContext.resume();
        }
    }
};

const queueAudioChunk = async (audioData) => {
    if (!audioContext) await initAudioContext();

    try {
        const audioBuffer = audioContext.createBuffer(1, audioData.length, 44100);
        audioBuffer.copyToChannel(audioData, 0);

        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);

        const currentTime = audioContext.currentTime;
        let startTime;

        if (isFirstChunk) {
            // Add small buffer for first chunk to prevent stutter
            startTime = currentTime + 0.1;
            nextStartTime = startTime + audioBuffer.duration;
            isFirstChunk = false;
        } else {
            startTime = Math.max(currentTime + 0.01, nextStartTime);
            nextStartTime = startTime + audioBuffer.duration;
        }

        source.start(startTime);

        source.onended = () => {
            if (startTime + audioBuffer.duration >= nextStartTime - 0.001) {
                isPlaying = false;
            }
        };

        isPlaying = true;

    } catch (error) {
        console.error("Error queueing audio chunk:", error);
    }
};

const websocket = cartesia.tts.websocket({
    container: "raw",
    encoding: "pcm_f32le",
    sampleRate: 44100,
});
await websocket.connect();

setInterval(() => {
    websocket.disconnect();
    websocket.connect();
}, 120000);

export default async (transcript) => {
    try {
        await initAudioContext();
        isFirstChunk = true; // Reset for new transcript

        const response = await websocket.send({
            modelId: "sonic",
            voice: {
                mode: "id",
                id: "421b3369-f63f-4b03-8980-37a44df1d4e8",
            },
            transcript: transcript,
            speed: "fast"
        });

        response.on("message", async (message) => {
            const parsedMessage = JSON.parse(message);

            if (parsedMessage.data && parsedMessage.data.length > 0) {
                let audioData;
                if (typeof parsedMessage.data === 'string') {
                    const binaryString = atob(parsedMessage.data);
                    const bytes = new Uint8Array(binaryString.length);
                    for (let i = 0; i < binaryString.length; i++) {
                        bytes[i] = binaryString.charCodeAt(i);
                    }
                    audioData = new Float32Array(bytes.buffer);
                } else if (parsedMessage.data instanceof ArrayBuffer) {
                    audioData = new Float32Array(parsedMessage.data);
                } else {
                    audioData = new Float32Array(parsedMessage.data);
                }

                await queueAudioChunk(audioData);
            }
        });

    } catch (error) {
        console.error(`Failed to connect to Cartesia: ${error}`);
        throw error;
    }

    return <></>
}
