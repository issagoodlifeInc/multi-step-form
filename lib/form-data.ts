export const steps = ["Your info", "Select plan", "Add-ons", "Summary"] as const;

export type StepLabel = (typeof steps)[number];

export interface Plan {
  name: "Arcade" | "Advanced" | "Pro";
  monthly: number;
  yearly: number;
  icon: "arcade" | "advanced" | "pro";
}

export interface AddOn {
  name: "Online service" | "Larger storage" | "Customizable Profile";
  description: string;
  monthly: number;
  yearly: number;
}

export const plans: Plan[] = [
  { name: "Arcade", monthly: 9, yearly: 90, icon: "arcade" },
  { name: "Advanced", monthly: 12, yearly: 120, icon: "advanced" },
  { name: "Pro", monthly: 15, yearly: 150, icon: "pro" },
];

export const addOns: AddOn[] = [
  { name: "Online service", description: "Access to multiplayer games", monthly: 1, yearly: 10 },
  { name: "Larger storage", description: "Extra 1TB of cloud save", monthly: 2, yearly: 20 },
  { name: "Customizable Profile", description: "Custom theme on your profile", monthly: 2, yearly: 20 },
];

export function formatPrice(amount: number, yearly: boolean): string {
  return `$${amount}/${yearly ? "yr" : "mo"}`;
}

export function priceOf(item: Plan | AddOn, yearly: boolean): number {
  return yearly ? item.yearly : item.monthly;
}

/** Total for the selected plan plus the selected add-ons. */
export function totalPrice(
  plan: Plan,
  yearly: boolean,
  selectedAddOns: AddOn["name"][],
): number {
  return (
    priceOf(plan, yearly) +
    selectedAddOns.reduce((sum, name) => {
      const item = addOns.find((addOn) => addOn.name === name);
      return sum + (item ? priceOf(item, yearly) : 0);
    }, 0)
  );
}
