
import { QuoteData } from '../types';

/**
 * Sends quote data to the configured Google Apps Script endpoint.
 */
export const saveToGoogleSheets = async (url: string, data: QuoteData): Promise<boolean> => {
  if (!url) return false;

  try {
    // We use a POST request to send the JSON data to the Apps Script web app
    const response = await fetch(url, {
      method: 'POST',
      mode: 'no-cors', // Apps Script web apps often require no-cors for simple calls or handling redirects
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    // Since 'no-cors' mode won't let us read the response, 
    // we assume success if no error was thrown during fetch.
    return true;
  } catch (error) {
    console.error('Error saving to Google Sheets:', error);
    return false;
  }
};
