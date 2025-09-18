export interface EditingOptions {
  aspectRatio: string;
  lightingStyle: string;
  cameraPerspective: string;
}

export interface GeneratedImageData {
  imageUrl: string | null;
  text: string | null;
}

export interface Option {
  value: string;
  label: string;
}

export interface PhotoshootOptions {
  productCategory: string;
  customProductCategory: string;
  targetAudience: string;
  customTargetAudience: string;
  photoStyle: string;
  customPhotoStyle: string;
  userKeywords: string;
}

export interface PhotoshootResultData {
  title: string;
  imageUrl: string;
  prompt: string;
}