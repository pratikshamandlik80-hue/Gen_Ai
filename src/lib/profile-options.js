// Shared vocabulary for profiles — used by the setup wizard, edit form and filters.
export const GENDERS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non-binary", label: "Non-binary" },
  { value: "other", label: "Other" },
];

export const INTERESTED_IN = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "everyone", label: "Everyone" },
];

export const GOALS = [
  { value: "something casual", label: "Something casual" },
  { value: "new friends", label: "New friends" },
  { value: "long-term", label: "Long-term" },
  { value: "still figuring it out", label: "Still figuring it out" },
];

export const INTERESTS = [
  "Music", "Live gigs", "Films", "Series binges", "Cricket", "Football", "Gym", "Yoga",
  "Running", "Coffee", "Street food", "Cooking", "Baking", "Travel", "Road trips", "Trekking",
  "Photography", "Art", "Reading", "Poetry", "Gaming", "Anime", "Dancing", "Stand-up comedy",
  "Fashion", "Thrifting", "Startups", "Coding", "Volunteering", "Pets", "Astrology", "Late-night talks",
];

export const LANGUAGES = [
  "English", "Hindi", "Bengali", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam",
  "Gujarati", "Punjabi", "Odia", "Assamese", "Urdu", "Konkani",
];

export const INDIAN_STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand",
  "West Bengal", "Chandigarh", "Jammu & Kashmir", "Puducherry",
];

export const EDUCATION_LEVELS = [
  "In college", "Graduated", "Postgraduate", "Diploma", "Self-taught", "Prefer not to say",
];

export const LIFESTYLE_FIELDS = [
  { key: "drinking", label: "Drinking", options: ["Never", "Socially", "Often"] },
  { key: "smoking", label: "Smoking", options: ["Never", "Socially", "Regularly"] },
  { key: "workout", label: "Workout", options: ["Never", "Sometimes", "Daily"] },
  { key: "diet", label: "Diet", options: ["Anything", "Vegetarian", "Vegan", "Eggetarian"] },
];

// Distance is expressed as a reach, because members share city and state rather than coordinates.
export const DISTANCE_OPTIONS = [
  { value: 50, label: "Within my city" },
  { value: 500, label: "Within my state" },
  { value: 3000, label: "Anywhere in India" },
];

export function distanceLabel(km) {
  const match = DISTANCE_OPTIONS.find((d) => d.value === km);
  return match ? match.label : "Anywhere in India";
}