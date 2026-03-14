/**
 * Configuration settings for the Alumni Scraper application
 */
const config = {
    // Server settings
    port: 3001,
    
    // Target website
    url: 'https://alumni.uohyd.ac.in/members',
    
    // Authentication credentials
    email: '23mcce15@uohyd.ac.in',
    password: 'Chandan@2004', // Consider using environment variables for sensitive data
    
    // Output settings
    outputFile: './alumni_data.json',
    
    // Debug settings
    logProgress: true,
    debugMode: false, // Set to true to see browser during scraping
    
    // Scraping settings
    batchSize: 20, // Number of alumni records to send at once via WebSocket
    screenshotsDir: './screenshots' // Directory to save debug screenshots
  };
  
  module.exports = { config };