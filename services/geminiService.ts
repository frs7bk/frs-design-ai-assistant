import { GoogleGenAI, Modality, Type } from "@google/genai";
import type { EditingOptions, GeneratedImageData, PhotoshootOptions, PhotoshootResultData } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes a style reference image and returns a text description.
 * @param base64Image The base64 encoded string of the style reference image.
 * @returns A promise that resolves to a string describing the image's style.
 */
export async function analyzeStyleReference(base64Image: string): Promise<string> {
  const imagePart = {
    inlineData: {
      mimeType: 'image/jpeg', // Assume jpeg, can be improved to detect mime type from file
      data: base64Image,
    },
  };
  const textPart = {
    text: `**TASK:** You are an expert art director and professional photographer with a master's degree in visual arts. Your task is to perform a highly detailed and technical analysis of the provided image. This analysis will be used to generate a photorealistic background scene.

**ANALYSIS CATEGORIES (Provide a detailed description for each):**

1.  **Overall Mood & Atmosphere:** Describe the dominant feeling or emotion the image evokes (e.g., serene, nostalgic, high-energy, mysterious, luxurious, minimalist).
2.  **Lighting Style & Quality:**
    *   **Key Light:** Identify the primary light source. Is it hard (creating sharp, defined shadows) or soft (diffused, gentle shadows)?
    *   **Direction:** From where is the light coming (e.g., side-lit, backlit, top-down)?
    *   **Color Temperature:** Is the light warm (yellow/orange tones), cool (blue tones), or neutral?
    *   **Examples:** "Soft, diffused side-lighting from a large window," "Hard, high-contrast top-down lighting creating dramatic shadows," "Golden hour backlighting."
3.  **Color Palette & Grading:**
    *   **Dominant Colors:** List the key colors.
    *   **Saturation:** Are the colors vibrant and saturated, or muted and desaturated?
    *   **Grading Style:** Describe the color grade (e.g., cinematic teal and orange, vintage sepia tones, clean and natural, high-contrast black and white).
4.  **Composition & Framing:**
    *   **Key Principles:** Mention any core compositional rules used (e.g., rule of thirds, leading lines, symmetry, negative space).
    *   **Depth of Field:** Is it a shallow depth of field with a blurry background (bokeh), or a deep depth of field where everything is in focus?
5.  **Environment & Textures:** Describe the physical materials and textures visible in the scene (e.g., "smooth polished concrete," "rough-hewn wood grain," "glossy reflective marble," "soft, textured linen").

**OUTPUT:** Your response must be a single, cohesive paragraph that synthesizes all these points into a rich, descriptive text suitable for an AI image generation prompt. Do not use markdown or headings in the final output.`,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] },
  });

  return response.text;
}

/**
 * Generates an edited image using a product photo and a detailed prompt.
 * Can optionally take a mask to edit a specific region.
 * @param base64Image The base64 encoded string of the product image.
 * @param mimeType The MIME type of the product image.
 * @param prompt The detailed text prompt for the image generation.
 * @param base64Mask Optional base64 encoded string of the mask image.
 * @returns A promise that resolves to an object containing the new image URL and any accompanying text.
 */
export async function generateEditedImage(
  base64Image: string,
  mimeType: string,
  prompt: string,
  base64Mask?: string
): Promise<GeneratedImageData> {
  const parts: ({ text: string } | { inlineData: { data: string, mimeType: string }})[] = [
    {
      inlineData: {
        data: base64Image,
        mimeType: mimeType,
      },
    },
  ];

  if (base64Mask) {
    parts.push({
      inlineData: {
        data: base64Mask,
        mimeType: 'image/png', // Masks from canvas are always PNG
      },
    });
  }

  parts.push({ text: prompt });


  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image-preview',
    contents: {
      parts: parts,
    },
    config: {
      responseModalities: [Modality.IMAGE, Modality.TEXT],
    },
  });

  let imageUrl: string | null = null;
  let text: string | null = null;

  if (response.candidates && response.candidates.length > 0) {
    for (const part of response.candidates[0].content.parts) {
      if (part.text) {
        text = part.text;
      } else if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
  }
  
  if (!imageUrl && text) {
    // If we got text but no image, it's likely a refusal message.
    // We can throw an error that includes this message for better user feedback.
    throw new Error(`Reason: ${text}`);
  }
  
  if (!imageUrl) {
    throw new Error("The model did not return an image. It may have been refused for safety reasons or an internal error.");
  }

  return { imageUrl, text };
}

/**
 * Generates a binary mask of the primary subject in an image.
 * @param base64Image The base64 encoded string of the image to mask.
 * @param mimeType The MIME type of the image.
 * @returns A promise that resolves to a base64 data URL of the black and white mask image.
 */
export async function generateSubjectMask(
  base64Image: string,
  mimeType: string
): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        {
          // This highly-specific prompt guides the model to produce a clean mask.
          text: `You are an expert at image segmentation. Your task is to identify the primary subject in this image and create a precise, binary mask for it. The output must be a single black and white mask image where the subject is pure white (#FFFFFF) and the background is pure black (#000000). Do not include any padding, margins, or extra elements. Do not output any text, only the image.`
        }
      ],
    },
    config: {
      responseModalities: [Modality.IMAGE, Modality.TEXT],
    },
  });

  if (response.candidates && response.candidates.length > 0) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
      if (part.text) {
        // The model responded with text, which is an error in this case.
        throw new Error(`Failed to generate mask. Reason: ${part.text}`);
      }
    }
  }

  throw new Error("The model did not return a mask image.");
}

/**
 * Generates 6 professional product photos by placing an uploaded product into new scenes
 * based on style options, streaming results via a callback.
 * @param base64Image The base64 encoded string of the product image.
 * @param mimeType The MIME type of the product image.
 * @param options The selected photoshoot style options.
 * @param onProgress A callback function that receives each generated image data object as it becomes available.
 * @param isThinkingMode A boolean to enable/disable AI creative direction.
 */
export async function generateProductPhotoshoot(
  base64Image: string,
  mimeType: string,
  options: PhotoshootOptions,
  onProgress: (result: PhotoshootResultData) => void,
  isThinkingMode: boolean
): Promise<void> {
    const getOptionValue = (selectValue: string, customValue: string) => {
        if (selectValue === '_custom_' && customValue.trim()) {
            return customValue.trim();
        }
        return selectValue;
    };

    const productCategoryValue = getOptionValue(options.productCategory, options.customProductCategory);
    const targetAudienceValue = getOptionValue(options.targetAudience, options.customTargetAudience);
    const photoStyleValue = getOptionValue(options.photoStyle, options.customPhotoStyle);
    const userKeywords = options.userKeywords || '';

    let prompts: {title: string, prompt: string}[];

    if (isThinkingMode) {
      // Step 1 (Thinking Mode ON): Generate creative photoshoot ideas from Gemini
      const ideasPrompt = `**MISSION:** You are a world-class brand strategist and professional commercial photographer. Your task is to adopt the mindset of a product owner and devise a visual strategy to make a product irresistible. You will create 6 distinct, experience-driven photoshoot concepts.

**PRODUCT BRIEF:**
*   **Product Category:** ${productCategoryValue}
*   **Target Audience:** ${targetAudienceValue}
*   **Desired Photo Style:** ${photoStyleValue}
*   **Additional User Keywords:** ${userKeywords || 'None provided. Focus on the core brief.'}

**YOUR STRATEGIC TASK:**
Based on the product brief, including any user keywords, generate a strategic set of 6 photoshoot concepts that tell a complete story and make the viewer feel like they are experiencing the product. The goal is not just to show the product, but to sell a feeling, a lifestyle, and a solution.

**INSTRUCTIONS FOR CONCEPT GENERATION:**
1.  **Analyze & Strategize:** Deeply consider the audience, style, and user keywords. What would make them stop scrolling? What story would resonate with them?
2.  **Create a Narrative Arc:** Your 6 concepts should flow logically, like a marketing campaign. Think about grabbing attention, building desire, showcasing quality, and creating an emotional connection.
3.  **Experiential Focus:** Each concept must be "experiential." Describe scenes that evoke senses, imply action, or tell a story. The viewer should feel something.
4.  **Concept Structure:** For each of the 6 concepts, provide:
    *   A short, evocative **'title'** (e.g., "Morning Ritual," "Artisan's Touch," "Urban Escape").
    *   A hyper-detailed and precise **'prompt'** for an AI image editor.
5.  **Prompt Requirements:**
    *   The prompt must ONLY describe the **background, scene, environment, lighting, and mood.**
    *   **DO NOT** describe the product. The prompt is for creating the "stage" where the real product photo will be placed.
    *   Use rich, sensory language. Be specific about textures (e.g., "rough-hewn oak table," "dew-kissed grass"), lighting (e.g., "soft, hazy morning light filtering through a window," "dramatic chiaroscuro lighting"), and mood (e.g., "a sense of calm focus," "vibrant, energetic joy").
    *   Ensure the concepts are varied: include a mix of close-ups, lifestyle scenes, and creative compositions.

**OUTPUT FORMAT:**
You must return your response as a valid JSON array of objects. Each object must have a "title" and a "prompt" key. Do not include any markdown formatting like \`\`\`json.`;

      const ideasSchema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "A short, catchy, and evocative title for the photoshoot concept (e.g., 'Urban Explorer', 'Minimalist Serenity')."
              },
              prompt: {
                type: Type.STRING,
                description: "A hyper-detailed and descriptive prompt for an AI image editor to create an experiential background scene for the product. This prompt must not describe the product itself."
              }
            },
            required: ['title', 'prompt']
          }
      };

      const ideasResponse = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: ideasPrompt,
          config: {
              responseMimeType: "application/json",
              responseSchema: ideasSchema,
          }
      });

      try {
          prompts = JSON.parse(ideasResponse.text.trim());
          if (!Array.isArray(prompts) || prompts.length === 0 || !prompts[0].title || !prompts[0].prompt) {
              throw new Error("Invalid JSON structure received from AI.");
          }
      } catch (e) {
          console.error("Failed to parse photoshoot ideas from AI:", e);
          console.error("Received text:", ideasResponse.text);
          throw new Error("The AI failed to generate creative photoshoot ideas. Please try adjusting your style options.");
      }
    } else {
        // Step 1 (Thinking Mode OFF): Use predefined standard prompts
        const sharedStyleDetails = `Incorporate a "${photoStyleValue}" style suitable for a "${targetAudienceValue}" audience. ${userKeywords ? `Also incorporate these specific elements: "${userKeywords}".` : ''}`;
        
        prompts = [
            {
                title: "Hero Shot",
                prompt: `A minimal, complementary colored studio background. The lighting should be perfect to make the product the central focus, creating a clean hero shot. ${sharedStyleDetails}`
            },
            {
                title: "Lifestyle Context",
                prompt: `A natural, aspirational real-world setting that resonates with the target audience. For example, a cozy cafe, a modern office desk, or a sunlit kitchen counter. ${sharedStyleDetails}`
            },
            {
                title: "In-Use Scene",
                prompt: `A scene with relevant, elegant objects that imply the product's function and value, without showing hands or people. ${sharedStyleDetails}`
            },
            {
                title: "Detail Macro Background",
                prompt: `A simple, textured background like rich wood grain, smooth marble, or soft linen that highlights the product's details. The background should be slightly out of focus (shallow depth of field). ${sharedStyleDetails}`
            },
            {
                title: "Creative Composition",
                prompt: `An artistic, creative scene featuring abstract elements, props, or dramatic lighting that evokes a mood related to the product. ${sharedStyleDetails}`
            },
            {
                title: "On a Pedestal",
                prompt: `A simple geometric pedestal (e.g., a stone block, wooden cube, or acrylic stand) with soft, diffused studio lighting against a clean background. ${sharedStyleDetails}`
            }
        ];
    }
    
    // Step 2: Generate images by placing the product in new scenes for each prompt
    for (const p of prompts) {
        try {
            const imagePart = {
                inlineData: { data: base64Image, mimeType: mimeType },
            };

            const masterPrompt = `**TASK:** You are an expert AI product photographer. Your task is to place the subject from the provided image into a new, photorealistic scene.

**CORE INSTRUCTION:** Re-imagine the product in the new setting described below.

**RULES FOR THE SUBJECT:**
1.  **PRESERVE IDENTITY:** You MUST keep the product's specific model, brand, color, texture, and all identifying details identical to the original image. The customer must recognize it as the exact same product.
2.  **ALLOW DYNAMIC POSES:** You HAVE CREATIVE FREEDOM to change the product's angle, orientation, and pose to make it look natural and dynamic within the new scene. It should not look like a simple copy-paste.
3.  **INTEGRATE LIGHTING:** The lighting and shadows on the product MUST be adjusted to perfectly match the new background's environment.

**NEW SCENE DESCRIPTION:**
${p.prompt}

**OUTPUT INSTRUCTIONS:**
- Your output must be ONLY the final, ultra-photorealistic, 8K, hyper-detailed image.
- The final image should look like it was shot on a DSLR with a prime lens.
- Do NOT output any text, descriptions, or conversational chat.`;

            const textPart = { text: masterPrompt };

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image-preview',
                contents: { parts: [imagePart, textPart] },
                config: {
                    responseModalities: [Modality.IMAGE, Modality.TEXT],
                },
            });

            let imageUrl: string | null = null;
            if (response.candidates && response.candidates.length > 0) {
                for (const part of response.candidates[0].content.parts) {
                    if (part.inlineData) {
                        const base64ImageBytes: string = part.inlineData.data;
                        imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
                        break;
                    }
                }
            }
            
            if (imageUrl) {
                const result: PhotoshootResultData = {
                    title: p.title,
                    imageUrl: imageUrl,
                    prompt: p.prompt
                };
                onProgress(result);
            } else {
                 console.error(`Failed to generate image for prompt: "${p.title}"`, response.text);
            }
        } catch (imageGenError) {
             console.error(`Failed to generate image for prompt: "${p.title}"`, imageGenError);
        }
    }
}

/**
 * Regenerates a single product photoshoot image by editing it based on user refinements.
 * @param base64Image The base64 encoded string of the image to edit.
 * @param mimeType The MIME type of the image.
 * @param refinementPrompt The user's instructions for what to change.
 * @returns A promise that resolves to the data URL of the new image.
 */
export async function regeneratePhotoshootImage(
  base64Image: string,
  mimeType: string,
  refinementPrompt: string
): Promise<string> {
    const finalPrompt = `You are a professional photo editor. Your task is to perform the following edit to the provided image: "${refinementPrompt}". Ensure the final result is photorealistic and seamlessly blended. Output only the final edited image. Do not output any text.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64Image,
                        mimeType: mimeType,
                    },
                },
                { text: finalPrompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
            }
            if (part.text) {
                // The model responded with text, which is an error in this case.
                throw new Error(`Failed to regenerate image. Reason: ${part.text}`);
            }
        }
    }

    throw new Error("The model did not return a regenerated image. It may have been refused for safety reasons.");
}