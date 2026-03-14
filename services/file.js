    /**
 * File service for handling file operations
 */
const fs = require('fs');
const path = require('path');

/**
 * Save the collected data to a JSON file
 * @param {Array} data - Alumni data to save
 * @param {String} outputFile - Path to the output file
 */
function saveDataToFile(data, outputFile) {
  if (!data || data.length === 0) {
    console.warn('No data to save!');
    return;
  }
  
  try {
    // Ensure directory exists
    const outputDir = path.dirname(outputFile);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const jsonString = JSON.stringify(data, null, 2);
    fs.writeFileSync(outputFile, jsonString);
    console.log(`Successfully saved ${data.length} alumni records to ${outputFile}`);
  } catch (error) {
    console.error('Error saving data to file:', error);
  }
}

/**
 * Load data from a JSON file
 * @param {String} inputFile - Path to the input file
 * @returns {Array} The loaded data
 */
function loadDataFromFile(inputFile) {
  try {
    if (!fs.existsSync(inputFile)) {
      console.warn(`Input file ${inputFile} does not exist`);
      return [];
    }
    
    const jsonString = fs.readFileSync(inputFile, 'utf8');
    const data = JSON.parse(jsonString);
    console.log(`Successfully loaded ${data.length} records from ${inputFile}`);
    return data;
  } catch (error) {
    console.error('Error loading data from file:', error);
    return [];
  }
}

module.exports = { saveDataToFile, loadDataFromFile };