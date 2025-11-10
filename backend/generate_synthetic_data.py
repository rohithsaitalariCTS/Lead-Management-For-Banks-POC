
import google.generativeai as genai
import os
import json
from dotenv import load_dotenv
from google.generativeai.types import HarmCategory, HarmBlockThreshold

# Load environment variables from .env file
load_dotenv()

def generate_synthetic_data():
    """
    Uses the Gemini API to generate synthetic lead data for a U.S. bank.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or "YOUR_API_KEY" in api_key:
        raise ValueError("GEMINI_API_KEY not found or not set in .env file. Please add it.")

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-2.5-flash')

    prompt = '''
    Generate a JSON array of 30 realistic but entirely fake and diverse leads for a U.S. Bank.
    The data should be clearly fictional and contain no real personal information.
    Each lead object must have the following fields:
    - "id": A unique integer starting from 1.
    - "name": A fictional full name.
    - "fico_score": An integer between 500 and 850.
    - "annual_income": An integer between 40000 and 250000.
    - "zip_code": A valid 5-digit U.S. ZIP code.
    - "product_interest": The product they are interested in. Choose from "Mortgage", "Auto Loan", "Credit Card", "Personal Loan", "Wealth Management".

    Ensure the output is only the raw JSON array, with no surrounding text or markdown.
    '''

    print("Generating synthetic data with Gemini 1.5 Flash... This may take a moment.")
    
    response = None  # Initialize response to None
    try:
        response = model.generate_content(
            prompt,
            safety_settings={
                HarmCategory.HARM_CATEGORY_HATE_SPEECH: HarmBlockThreshold.BLOCK_NONE,
                HarmCategory.HARM_CATEGORY_HARASSMENT: HarmBlockThreshold.BLOCK_NONE,
                HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT: HarmBlockThreshold.BLOCK_NONE,
                HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_NONE,
            }
        )

        # Check if the response has parts, if not, it was likely blocked.
        if not response.parts:
            block_reason = response.prompt_feedback.block_reason.name if response.prompt_feedback else "Unknown"
            print(f"Error: The response from the API was empty. This is likely due to safety settings.")
            print(f"Block Reason: {block_reason}")
            return

        json_response_text = response.text.strip().replace("```json", "").replace("```", "").strip()
        
        parsed_json = json.loads(json_response_text)

        file_path = "synthetic_data.json"
        with open(file_path, "w") as f:
            json.dump(parsed_json, f, indent=4)

        print(f"Successfully generated and saved {len(parsed_json)} leads to {file_path}")

    except Exception as e:
        print(f"An error occurred during data generation: {e}")
        if response:
            print("Full API response object:", response)

if __name__ == "__main__":
    generate_synthetic_data()
