import type { Option } from './types';

export const ASPECT_RATIOS: Option[] = [
  { value: '1:1', label: 'Square (1:1)' },
  { value: '4:3', label: 'Landscape (4:3)' },
  { value: '3:4', label: 'Portrait (3:4)' },
  { value: '16:9', label: 'Widescreen (16:9)' },
  { value: '9:16', label: 'Tall (9:16)' },
];

export const LIGHTING_STYLES: Option[] = [
  { value: 'Studio Light', label: 'Studio' },
  { value: 'Natural Light', label: 'Natural' },
  { value: 'Dramatic Lighting', label: 'Dramatic' },
  { value: 'Backlit', label: 'Backlit' },
  { value: 'Soft Light', label: 'Soft' },
];

export const CAMERA_PERSPECTIVES: Option[] = [
  { value: 'Eye-level', label: 'Eye-level' },
  { value: 'High-angle', label: 'High-angle' },
  { value: 'Low-angle', label: 'Low-angle' },
  { value: 'Dutch angle', label: 'Dutch Angle' },
  { value: 'Macro shot', label: 'Macro' },
];

export const PRODUCT_CATEGORIES: Option[] = [
    { value: 'Accessories', label: 'Accessories (Watch, Wallet)' },
    { value: 'Beauty', label: 'Beauty (Cosmetics, Skincare)' },
    { value: 'Electronics', label: 'Electronics (Headphones, Gadgets)' },
    { value: 'Fashion', label: 'Fashion (Shoes, Handbags)' },
    { value: 'Food & Drink', label: 'Food & Drink (Packaged Goods)' },
    { value: 'Home Goods', label: 'Home Goods (Decor, Candles)' },
    { value: '_custom_', label: 'Custom...' },
];

export const TARGET_AUDIENCES: Option[] = [
    { value: 'General', label: 'General Audience' },
    { value: 'Young & Trendy', label: 'Young & Trendy' },
    { value: 'Professional & Business', label: 'Professional & Business' },
    { value: 'Luxury & High-End', label: 'Luxury & High-End' },
    { value: 'Family & Home', label: 'Family & Home' },
    { value: 'Outdoor & Adventure', label: 'Outdoor & Adventure' },
    { value: '_custom_', label: 'Custom...' },
];

export const PHOTO_STYLES: Option[] = [
    { value: 'Clean & Minimalist', label: 'Clean & Minimalist' },
    { value: 'Warm & Natural', label: 'Warm & Natural' },
    { value: 'Bold & Vibrant', label: 'Bold & Vibrant' },
    { value: 'Dark & Moody', label: 'Dark & Moody' },
    { value: 'Futuristic & Tech', label: 'Futuristic & Tech' },
    { value: 'Elegant & Sophisticated', label: 'Elegant & Sophisticated' },
    { value: '_custom_', label: 'Custom...' },
];