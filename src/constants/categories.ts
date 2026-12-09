import { EventCategory } from "../types/event";

//UI label per backend EventCategory
export const CATEGORY_LABELS: Record<EventCategory, string> = {
    TECH: "Tech",
    OUTDOOR: "Outdoors",
    MUSIC: "Music",
    FOOD_AND_DRINK: "Food",
    ARTS: "Art",
    SPORTS: "Sports",
    GAMING: "Gaming",
    COOKING: "Cooking",
    EDUCATION: "Education",
    OTHER: "Other",
};

//display order for category pickers
export const EVENT_CATEGORIES: { label: string; value: EventCategory }[] = (
    Object.keys(CATEGORY_LABELS) as EventCategory[]
).map((value) => ({ label: CATEGORY_LABELS[value], value }));
