import os from 'os';

/**
 * Automatically detect the best IP address to use for the server
 * Works on any machine without hardcoding IPs
 */
export function getLocalIP() {
  const interfaces = os.networkInterfaces();
  
  // Try to find the best IP address
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        // Prefer addresses starting with 192.168 (most common home networks)
        if (iface.address.startsWith('192.168')) {
          return iface.address;
        }
        // Also accept 10.x.x.x and 172.16-31.x.x (private networks)
        if (iface.address.startsWith('10.') || 
            /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(iface.address)) {
          return iface.address;
        }
        // Accept any other non-localhost IPv4
        return iface.address;
      }
    }
  }
  
  // Fallback to localhost if no network interface found
  return 'localhost';
}

/**
 * Get the public URL for the server
 * Checks environment variables first, then auto-detects
 */
export function getPublicURL(port = 18080) {
  // 1. Check if explicitly set via environment variable (highest priority)
  if (process.env.PUBLIC_URL) {
    return process.env.PUBLIC_URL;
  }
  
  // 2. Check if deployed to a cloud platform
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  if (process.env.RENDER_EXTERNAL_URL) {
    return process.env.RENDER_EXTERNAL_URL;
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  }
  if (process.env.HEROKU_APP_NAME) {
    return `https://${process.env.HEROKU_APP_NAME}.herokuapp.com`;
  }
  
  // 3. Auto-detect local network IP
  const localIP = getLocalIP();
  const protocol = process.env.USE_HTTPS === 'true' ? 'https' : 'http';
  
  return `${protocol}://${localIP}:${port}`;
}

/**
 * Display network information on startup
 */
export function displayNetworkInfo(port, publicURL) {
  const localIP = getLocalIP();
  
  console.log(`\n🌐 Network Configuration:`);
  console.log(`   Auto-detected IP: ${localIP}`);
  console.log(`   Local Access:     http://localhost:${port}`);
  
  if (localIP !== 'localhost') {
    console.log(`   Network Access:   http://${localIP}:${port}`);
    console.log(`   📱 Phone/Tablet:  http://${localIP}:${port}`);
  }
  
  if (publicURL && !publicURL.includes('localhost') && !publicURL.includes(localIP)) {
    console.log(`   🌍 Public URL:    ${publicURL}`);
  }
  
  console.log(`\n💡 Share the Network URL with others on your WiFi!`);
  console.log(`💡 For internet access, deploy to cloud or use ngrok\n`);
}

