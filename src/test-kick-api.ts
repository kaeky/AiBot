import axios from 'axios';
import dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Cargar variables de entorno
dotenv.config();

interface KickStreamData {
  isLive: boolean;
  hlsUrl?: string;
  title?: string;
  viewers?: number;
  channelId?: string;
}

async function getKickStreamData(channelName: string): Promise<KickStreamData> {
  try {
    console.log(`Fetching data for channel: ${channelName}`);

    const response = await axios.get(
      `https://kick.com/api/v2/channels/${channelName}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      }
    );

    const data = response.data;
    console.log('Channel data:', JSON.stringify(data, null, 2));

    // Verificar si hay stream en vivo
    // Kick estructura: livestream.is_live indica si está online
    // playback_url está en el nivel superior (no dentro de livestream)
    if (data.livestream && data.livestream.is_live && data.playback_url) {
      return {
        isLive: true,
        hlsUrl: data.playback_url,
        title: data.livestream.session_title,
        viewers: data.livestream.viewer_count || 0,
        channelId: data.chatroom?.id
      };
    }

    return { isLive: false };

  } catch (error: any) {
    console.error('Error fetching Kick data:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    throw error;
  }
}

// Test principal
async function main() {
  // REEMPLAZA CON TU CANAL DE KICK
  const channelName = process.env.KICK_CHANNEL_NAME || 'TU_CANAL_AQUI';

  console.log('=== Kick API Test ===\n');
  console.log(`Testing channel: ${channelName}\n`);

  try {
    const streamData = await getKickStreamData(channelName);

    console.log('\n=== Results ===');
    console.log('Is Live:', streamData.isLive);

    if (streamData.isLive) {
      console.log('Title:', streamData.title);
      console.log('Viewers:', streamData.viewers);
      console.log('HLS URL:', streamData.hlsUrl);
      console.log('Chat Room ID:', streamData.channelId);

      // Guardar HLS URL en archivo para script de captura
      const dataDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(path.join(dataDir, 'hls_url.txt'), streamData.hlsUrl || '');

      console.log('\n✅ SUCCESS: Stream is live and HLS URL obtained!');
      console.log('\nNext step: Test capturing video with FFmpeg');
      console.log('\nOption 1 (PowerShell):');
      console.log('  .\\scripts\\test-capture.ps1');
      console.log('\nOption 2 (Manual):');
      console.log(`  ffmpeg -i "${streamData.hlsUrl}" -c copy -t 30 test.mp4`);
    } else {
      console.log('\n⚠️  Channel is offline');
      console.log('Start a stream on your Kick channel and run this again');
    }

  } catch (error) {
    console.error('\n❌ FAILED: Could not get stream data');
    console.error('Make sure:');
    console.error('1. Channel name is correct');
    console.error('2. You have internet connection');
    console.error('3. Kick API is accessible');
  }
}

main();
