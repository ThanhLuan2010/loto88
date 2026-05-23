import axios from 'axios';

/**
 * Sends data to a Google Sheet via a Google Apps Script Web App.
 * @param scriptUrl The URL of the deployed Google Apps Script.
 * @param data The object containing key-value pairs to append to the sheet.
 */
export const submitToGoogleSheets = async (scriptUrl: string, data: any) => {
  try {
    // We use a simple POST request. Google Apps Script handles this via doPost(e)
    const response = await axios.post(scriptUrl, JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error submitting to Google Sheets:', error);
    throw error;
  }
};

/**
 * Fetches data from Google Sheets via Google Apps Script Web App.
 * @param scriptUrl The URL of the deployed Google Apps Script.
 * @param action The action parameter (e.g. 'get_results') to query.
 */
export const getFromGoogleSheets = async (scriptUrl: string, action: string) => {
  try {
    const response = await axios.get(`${scriptUrl}?action=${action}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching from Google Sheets:', error);
    throw error;
  }
};
