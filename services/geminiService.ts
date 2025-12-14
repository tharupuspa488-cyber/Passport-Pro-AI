
import { GoogleGenAI, Type } from "@google/genai";
import { ComplianceResult, AIToolType } from "../types";

const SYSTEM_INSTRUCTION = `You are an expert Passport Photo Compliance Officer. 
Your job is to analyze images and strictly determine if they meet international passport photo standards.
You should check for:
1. Background: Must be plain, uniform, white or light grey. No shadows, no objects, no other people.
2. Lighting: Even lighting, no shadows on face or background, no red-eye.
3. Pose: Face centered, looking straight at camera, neutral expression (no smiling, mouth closed), eyes open and visible.
4. Quality: Sharp focus, no pixelation, correct color balance.
5. Obstructions: No hair covering eyes, no glare on glasses (glasses preferrably removed), no headwear (unless religious).

Be strict but helpful. Provide actionable suggestions.`;

// Helper to safely get env var
const getApiKey = () => {
  try {
    return process.env.API_KEY;
  } catch (e) {
    return undefined;
  }
};

export async function checkPhotoCompliance(base64Image: string): Promise<ComplianceResult> {
  try {
    const apiKey = getApiKey();
    if (!apiKey) {
      console.warn("No API Key found. Returning mock compliance.");
      return {
        isCompliant: true,
        score: 85,
        issues: ["API Key missing - Mock Check"],
        suggestions: ["Add API key to get real AI analysis."]
      };
    }

    const ai = new GoogleGenAI({ apiKey });

    // Clean base64 string if it contains data prefix
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          },
          {
            text: "Analyze this photo for passport compliance. Return a JSON object with compliance details."
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCompliant: { type: Type.BOOLEAN },
            score: { type: Type.INTEGER, description: "0 to 100" },
            issues: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of specific problems found"
            },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Actionable advice to fix the problems"
            }
          },
          required: ["isCompliant", "score", "issues", "suggestions"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text) as ComplianceResult;
    return result;

  } catch (error) {
    console.error("Compliance check failed:", error);
    return {
      isCompliant: false,
      score: 0,
      issues: ["AI Service Unavailable"],
      suggestions: ["Please check manually using the guidelines."]
    };
  }
}

export async function processImageWithAI(base64Image: string, toolType: AIToolType, option: string = ''): Promise<string> {
    const apiKey = getApiKey();
    if (!apiKey) {
        throw new Error("API Key is required for AI features");
    }

    const ai = new GoogleGenAI({ apiKey });
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
    
    let prompt = "";
    // Use gemini-2.5-flash-image for all tasks
    const model = 'gemini-2.5-flash-image';
    
    // NOTE: Prompts are structured as direct commands to "Edit" the image.
    switch (toolType) {
        case AIToolType.REMOVE_BG:
            let colorDesc = option || 'white';
            
            if (colorDesc === 'natural') {
                prompt = `Edit this image to replace the background with a realistic, professional natural background (e.g. a softly blurred modern office, bright park, or city bokeh). 
                - Keep the person exactly the same.
                - Ensure the lighting on the subject looks integrated with the new environment.
                - The background should be complimentary, having depth, and not distracting.`;
            } else {
                if (colorDesc === 'white') colorDesc = 'pure white';
                else if (colorDesc === 'light blue') colorDesc = 'pale blue';
                else if (colorDesc === 'blue') colorDesc = 'dark blue';
                else if (colorDesc === 'light grey') colorDesc = 'light grey';
                else if (colorDesc.startsWith('#')) colorDesc = `hex color ${colorDesc}`;

                prompt = `Edit this image to replace the background with a solid ${colorDesc} background. Keep the person exactly the same. Ensure clean edges around hair.`;
            }
            break;
            
        case AIToolType.ENHANCE:
            prompt = `Edit this image to transform it into ultra-high-definition quality (Remini-style).
            Follow this strict chain of thought for restoration:
            1. BLIND FACE RESTORATION: Use generative priors to reconstruct high-fidelity facial details (iris patterns, eyelashes, skin pores) even if the source is blurry.
            2. SUPER-RESOLUTION: Upscale the image to 4K clarity, sharpening edges without halos.
            3. DENOISING: Completely remove JPEG artifacts and sensor noise.
            4. LIGHTING: Normalize exposure and enhance micro-contrast for a professional studio look.
            Output a photorealistic, razor-sharp image.`;
            break;

        case AIToolType.REPAIR:
            let repairFocus = "";
            if (option === 'scratches') {
                repairFocus = "Focus intensively on inpainting: detect and heal all scratches, white cracks, tears, and dust specks. Blend textures seamlessly.";
            } else if (option === 'noise') {
                repairFocus = "Focus intensively on denoising: remove heavy grain, color noise, and salt-and-pepper noise while preserving edge detail.";
            } else {
                repairFocus = "Perform a balanced full restoration: fix scratches, reduce noise, and correct fading.";
            }

            prompt = `Edit this image to restore it. ${repairFocus}
            1. Detect physical damage (scratches, creases) and digitally heal them using surrounding texture.
            2. Reconstruct missing or damaged parts of the face using symmetry and anatomical context.
            3. Correct color casts (yellowing/fading) to restore natural original colors.
            4. Sharpen soft details.
            The result should look like the original photo was taken today with a high-end camera.`;
            break;

        case AIToolType.COLORIZE:
            prompt = `Edit this image to colorize it. Analyze the scene and apply realistic, historically accurate colors. 
            - Skin tones must be natural and diverse based on features.
            - Clothing and background should have subtle, realistic saturation.
            - Maintain the original lighting contrast.`;
            break;

        case AIToolType.UNBLUR:
            prompt = `Edit this image to unblur it. 
            - Correct motion blur and out-of-focus optics.
            - Deconvolve the blur kernel to reveal sharp details.
            - Focus specifically on sharpening the eyes and mouth.`;
            break;

        case AIToolType.RETOUCH:
            prompt = `Edit this image to perform beauty retouching.
            - Smooth skin texture while retaining natural pores (do not make it look plastic).
            - Reduce dark circles and blemishes.
            - Brighten the eyes and whiten teeth subtly.
            - Add a soft, flattering light glow.`;
            break;
        
        case AIToolType.MAKEUP:
            if (option === 'female') {
                prompt = `Edit this image to apply professional female makeup suitable for a passport photo.
                - Apply subtle foundation to even skin tone.
                - Add tasteful lipstick (natural red/pink).
                - Apply eyeliner and mascara to define the eyes.
                - Add a touch of blush to the cheeks.
                - Ensure the look is polished but not overly dramatic.`;
            } else {
                prompt = `Edit this image to apply professional male grooming.
                - Smooth the skin texture and conceal blemishes.
                - Groom the eyebrows for a neat appearance.
                - Reduce shine (matte finish).
                - Remove dark circles under eyes.
                - Ensure a clean, sharp, and masculine look.`;
            }
            break;

        case AIToolType.OUTFIT:
            // Parse options like "male:navy", "female:black", "shirt:blue", "shoes:black"
            const [outfitType, outfitColor] = option.includes(':') ? option.split(':') : [option, ''];
            
            let targetColor = outfitColor;
            if (!targetColor) {
                 if (outfitType === 'male') targetColor = 'dark navy';
                 if (outfitType === 'female') targetColor = 'black';
                 if (outfitType === 'shirt') targetColor = 'light blue';
                 if (outfitType === 'male_pant') targetColor = 'white';
                 if (outfitType === 'female_pant') targetColor = 'white';
                 if (outfitType === 'shoes') targetColor = 'black';
                 if (outfitType === 'slippers') targetColor = 'brown';
            }
            
            // Handle hex
            if (targetColor.startsWith('#')) targetColor = `hex color ${targetColor}`;

            // Handle Footwear separately
            if (outfitType === 'shoes' || outfitType === 'slippers') {
                const footwearType = outfitType === 'shoes' ? 'formal leather dress shoes' : 'casual slippers or sandals';
                prompt = `Edit this image to change the person's footwear to ${targetColor} ${footwearType}.
                - Replace existing shoes or bare feet with the requested footwear.
                - Ensure the perspective matches the ground/floor.
                - Preserve the rest of the outfit and person completely.`;
            } else {
                // Clothing Logic
                let baseOutfit = "";
                if (outfitType === 'female') {
                    baseOutfit = `professional corporate woman's ${targetColor} blazer over a simple white blouse`;
                } else if (outfitType === 'shirt') {
                    baseOutfit = `casual but smart ${targetColor} button-down collared shirt`;
                } else if (outfitType === 'male_pant') {
                    baseOutfit = `formal men's ${targetColor} dress shirt (pant-shirt style), crisp collar, professional`;
                } else if (outfitType === 'female_pant') {
                    baseOutfit = `formal women's ${targetColor} dress shirt or blouse (pant-suit style top), professional`;
                } else {
                    // Default male suit
                    baseOutfit = `professional corporate man's ${targetColor} suit, crisp white shirt, and silk tie`;
                }
                
                prompt = `Edit this image to change the person's clothing to a ${baseOutfit}.
                - CRITICAL: Preserve the original face, head, hair, and neck completely unchanged.
                - Generate a realistic high-quality fabric texture.
                - Ensure the lighting on the clothes matches the lighting on the face.
                - The fit should be natural around the shoulders and neck, blending seamlessly with the skin.
                - Maintain the original background.`;
            }
            break;
        
        case AIToolType.HAIR:
            if (option === 'black_hair') {
                prompt = `Edit this image to dye the person's hair natural black.
                - Apply a deep, rich black color to the hair.
                - Ensure the texture and shine of the hair remains realistic (not flat black).
                - Preserve the original hairstyle and volume exactly.
                - Ensure clean masking around the forehead and ears.`;
            } else if (option === 'short') {
                prompt = `Edit this image to give the person a neat, short professional haircut suitable for a passport photo.
                - Style: Classic short cut / crew cut / neat trim.
                - Ensure the face remains fully visible (no bangs covering eyes).
                - Match the hair color to their eyebrows or original hair root color.`;
            } else if (option === 'long') {
                 prompt = `Edit this image to give the person long, neat hair.
                - Style: Straight or wavy long hair, tucked behind shoulders if possible to keep face clear.
                - Ensure the hairline looks natural.
                - Match the hair color to their original hair.`;
            } else if (option === 'bald') {
                 prompt = `Edit this image to make the person bald / shaved head.
                - Remove hair realistically.
                - Match skin tone of the scalp to the forehead.
                - Ensure realistic lighting on the head.`;
            }
            break;
    }

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: cleanBase64,
                            mimeType: 'image/jpeg'
                        }
                    },
                    {
                        text: prompt
                    }
                ]
            }
        });

        // 1. Try to find the image part
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData && part.inlineData.data) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        
        // 2. If no image, check if there is a text part (Model might be explaining why it refused)
        let textResponse = "";
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.text) {
                textResponse += part.text;
            }
        }
        
        if (textResponse) {
            console.warn("AI returned text instead of image:", textResponse);
            // Throw a user-friendly error if the model refused
            if (textResponse.toLowerCase().includes("cannot") || textResponse.toLowerCase().includes("sorry") || textResponse.toLowerCase().includes("policy")) {
                 throw new Error(`AI Request Refused: ${textResponse}`);
            }
        }

        throw new Error("No image generated by AI. The model may have blocked the request or returned an empty response.");

    } catch (error: any) {
        console.error("AI Image Processing Failed:", error);
        
        if (error.status === 403 || (error.message && error.message.includes("403"))) {
             throw new Error("Permission Denied: Your API Key does not have access to this model.");
        }
        
        // Pass through specific errors
        throw error;
    }
}
