"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { addOns, formatPrice, plans, priceOf, steps, totalPrice } from "../lib/form-data";
import type { AddOn, Plan } from "../lib/form-data";
import { validateInfo } from "../lib/validation";
import type { InfoErrors, PersonalInfo } from "../lib/validation";

const STORAGE_KEY = "multi-step-form-progress-v1";

interface SavedProgress {
  step: number;
  highestStep: number;
  info: PersonalInfo;
  yearly: boolean;
  plan: Plan["name"];
  selectedAddOns: AddOn["name"][];
}

const emptyInfo: PersonalInfo = { name: "", email: "", phone: "" };

const fields: {
  name: keyof PersonalInfo;
  label: string;
  placeholder: string;
  type: "text" | "email" | "tel";
  autoComplete: string;
}[] = [
  { name: "name", label: "Name", placeholder: "e.g. Stephen King", type: "text", autoComplete: "name" },
  { name: "email", label: "Email Address", placeholder: "e.g. stephenking@lorem.com", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone Number", placeholder: "e.g. +1 234 567 890", type: "tel", autoComplete: "tel" },
];

function loadProgress(): SavedProgress | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const p = parsed as Partial<SavedProgress>;
    if (typeof p.step !== "number" || p.step < 1 || p.step > 4) return null;
    if (!p.info || typeof p.info.name !== "string") return null;
    return {
      step: p.step,
      highestStep: typeof p.highestStep === "number" ? p.highestStep : p.step,
      info: {
        name: p.info.name,
        email: typeof p.info.email === "string" ? p.info.email : "",
        phone: typeof p.info.phone === "string" ? p.info.phone : "",
      },
      yearly: p.yearly === true,
      plan: plans.some((item) => item.name === p.plan) ? (p.plan as Plan["name"]) : "Arcade",
      selectedAddOns: Array.isArray(p.selectedAddOns)
        ? p.selectedAddOns.filter((name): name is AddOn["name"] =>
            addOns.some((item) => item.name === name),
          )
        : [],
    };
  } catch {
    return null;
  }
}

export default function Home() {
  const [step, setStep] = useState(1);
  const [highestStep, setHighestStep] = useState(1);
  const [info, setInfo] = useState<PersonalInfo>(emptyInfo);
  const [errors, setErrors] = useState<InfoErrors>({});
  const [yearly, setYearly] = useState(false);
  const [plan, setPlan] = useState<Plan["name"]>("Arcade");
  const [selectedAddOns, setSelectedAddOns] = useState<AddOn["name"][]>([]);
  const [restored, setRestored] = useState(false);

  // Restore saved progress once, after the first render (localStorage
  // does not exist during server rendering).
  useEffect(() => {
    const saved = loadProgress();
    if (saved) {
      setStep(saved.step);
      setHighestStep(saved.highestStep);
      setInfo(saved.info);
      setYearly(saved.yearly);
      setPlan(saved.plan);
      setSelectedAddOns(saved.selectedAddOns);
    }
    setRestored(true);
  }, []);

  // Save progress on every change, so a refresh keeps the form.
  useEffect(() => {
    if (!restored || step >= 5) return;
    try {
      const progress: SavedProgress = { step, highestStep, info, yearly, plan, selectedAddOns };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Storage full or unavailable — the form still works in memory.
    }
  }, [restored, step, highestStep, info, yearly, plan, selectedAddOns]);

  const selectedPlan: Plan = plans.find((item) => item.name === plan) ?? plans[0];
  const total = totalPrice(selectedPlan, yearly, selectedAddOns);

  function goToStep(target: number): void {
    // Only steps already visited can be jumped back to.
    if (target < 1 || target > highestStep) return;
    setStep(target);
  }

  function advance(to: number): void {
    setStep(to);
    setHighestStep((current) => Math.max(current, to));
  }

  function nextStep(event?: FormEvent): void {
    event?.preventDefault();
    if (step === 1) {
      const validation = validateInfo(info);
      setErrors(validation);
      if (Object.keys(validation).length) return;
    }
    advance(Math.min(step + 1, 5));
  }

  function confirm(event: FormEvent): void {
    event.preventDefault();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors on confirm.
    }
    advance(5);
  }

  function startOver(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors on reset.
    }
    setInfo(emptyInfo);
    setErrors({});
    setYearly(false);
    setPlan("Arcade");
    setSelectedAddOns([]);
    setHighestStep(1);
    setStep(1);
  }

  function updateInfo(event: FormEvent<HTMLInputElement>): void {
    const { name, value } = event.currentTarget;
    const key = name as keyof PersonalInfo;
    setInfo((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function toggleAddOn(name: AddOn["name"]): void {
    setSelectedAddOns((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  }

  return (
    <main className="page-shell">
      <section className="form-card" aria-label="Subscription setup">
        <nav className="step-sidebar" aria-label="Form steps">
          <ol className="step-list">
            {steps.map((label, index) => {
              const number = index + 1;
              const reachable = number <= highestStep;
              return (
                <li className="step-item" key={label}>
                  <button
                    aria-current={step === number ? "step" : undefined}
                    aria-label={`Go to step ${number}: ${label}`}
                    className="step-button"
                    disabled={!reachable}
                    onClick={() => goToStep(number)}
                    type="button"
                  >
                    <span className={`step-number${step === number ? " is-active" : ""}`}>{number}</span>
                    <span className="step-copy">
                      <span className="step-eyebrow">Step {number}</span>
                      <span className="step-label">{label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {step < 5 ? (
          <div className="step-content" key={step}>
            {step === 1 && (
              <form className="step-form" onSubmit={nextStep} noValidate>
                <header className="step-heading">
                  <h1>Personal info</h1>
                  <p>Please provide your name, email address, and phone number.</p>
                </header>
                <div className="field-list">
                  {fields.map((field) => (
                    <div className="field" key={field.name}>
                      <div className="field-label-row">
                        <label htmlFor={field.name}>{field.label}</label>
                        {errors[field.name] && (
                          <span className="field-error" id={`${field.name}-error`}>
                            {errors[field.name]}
                          </span>
                        )}
                      </div>
                      <input
                        autoComplete={field.autoComplete}
                        aria-invalid={Boolean(errors[field.name])}
                        aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                        id={field.name}
                        name={field.name}
                        onChange={updateInfo}
                        placeholder={field.placeholder}
                        type={field.type}
                        value={info[field.name]}
                      />
                    </div>
                  ))}
                </div>
                <div className="form-actions form-actions-first">
                  <button className="button button-primary" type="submit">
                    Next Step
                  </button>
                </div>
              </form>
            )}

            {step === 2 && (
              <form className="step-form" onSubmit={nextStep}>
                <header className="step-heading">
                  <h1>Select your plan</h1>
                  <p>You have the option of monthly or yearly billing.</p>
                </header>
                <fieldset className="plan-options">
                  <legend className="visually-hidden">Choose a plan</legend>
                  {plans.map((item) => (
                    <label className={`plan-card${plan === item.name ? " is-selected" : ""}`} key={item.name}>
                      <input
                        checked={plan === item.name}
                        name="plan"
                        onChange={() => setPlan(item.name)}
                        type="radio"
                        value={item.name}
                      />
                      <span className={`plan-icon icon-${item.icon}`} aria-hidden="true" />
                      <span className="plan-details">
                        <span className="plan-name">{item.name}</span>
                        <span className="plan-price">{formatPrice(priceOf(item, yearly), yearly)}</span>
                        {yearly && <span className="plan-promo">2 months free</span>}
                      </span>
                    </label>
                  ))}
                </fieldset>
                <div className="billing-toggle">
                  <span className={!yearly ? "is-current" : ""}>Monthly</span>
                  <button
                    aria-checked={yearly}
                    aria-label="Yearly billing"
                    className="switch"
                    onClick={() => setYearly((current) => !current)}
                    role="switch"
                    type="button"
                  >
                    <span />
                  </button>
                  <span className={yearly ? "is-current" : ""}>Yearly</span>
                </div>
                <div className="form-actions">
                  <button className="button button-back" onClick={() => setStep(1)} type="button">
                    Go Back
                  </button>
                  <button className="button button-primary" type="submit">
                    Next Step
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <form className="step-form" onSubmit={nextStep}>
                <header className="step-heading">
                  <h1>Pick add-ons</h1>
                  <p>Add-ons help enhance your gaming experience.</p>
                </header>
                <fieldset className="extra-options">
                  <legend className="visually-hidden">Optional add-ons</legend>
                  {addOns.map((item) => {
                    const checked = selectedAddOns.includes(item.name);
                    return (
                      <label className={`extra-card${checked ? " is-selected" : ""}`} key={item.name}>
                        <input
                          checked={checked}
                          onChange={() => toggleAddOn(item.name)}
                          type="checkbox"
                          value={item.name}
                        />
                        <span className="custom-checkbox" aria-hidden="true" />
                        <span className="extra-copy">
                          <span className="extra-name">{item.name}</span>
                          <span className="extra-description">{item.description}</span>
                        </span>
                        <span className="extra-price">+{formatPrice(priceOf(item, yearly), yearly)}</span>
                      </label>
                    );
                  })}
                </fieldset>
                <div className="form-actions">
                  <button className="button button-back" onClick={() => setStep(2)} type="button">
                    Go Back
                  </button>
                  <button className="button button-primary" type="submit">
                    Next Step
                  </button>
                </div>
              </form>
            )}

            {step === 4 && (
              <form className="step-form" onSubmit={confirm}>
                <header className="step-heading">
                  <h1>Finishing up</h1>
                  <p>Double-check everything looks OK before confirming.</p>
                </header>
                <div className="summary">
                  <div className="summary-plan">
                    <div>
                      <p className="summary-plan-name">
                        {selectedPlan.name} ({yearly ? "Yearly" : "Monthly"})
                      </p>
                      <button className="text-link" onClick={() => setStep(2)} type="button">
                        Change
                      </button>
                    </div>
                    <strong>{formatPrice(priceOf(selectedPlan, yearly), yearly)}</strong>
                  </div>
                  {selectedAddOns.length > 0 && (
                    <div className="summary-extras">
                      {selectedAddOns.map((name) => {
                        const item = addOns.find((addOn) => addOn.name === name);
                        if (!item) return null;
                        return (
                          <div className="summary-extra" key={name}>
                            <span>{name}</span>
                            <span>+{formatPrice(priceOf(item, yearly), yearly)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="summary-total">
                  <span>Total (per {yearly ? "year" : "month"})</span>
                  <strong>{formatPrice(total, yearly)}</strong>
                </div>
                <div className="form-actions">
                  <button className="button button-back" onClick={() => setStep(3)} type="button">
                    Go Back
                  </button>
                  <button className="button button-confirm" type="submit">
                    Confirm
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <section className="thank-you" aria-labelledby="thank-you-title">
            <div className="thank-you-icon" aria-hidden="true" />
            <h1 id="thank-you-title">Thank you!</h1>
            <p>
              Thanks for confirming your subscription! We hope you have fun using our platform. If you
              ever need support, please feel free to email us at{" "}
              <a href="mailto:support@loremgaming.com">support@loremgaming.com</a>.
            </p>
            <div className="form-actions">
              <button className="button button-back" onClick={startOver} type="button">
                Start a new subscription
              </button>
            </div>
          </section>
        )}
      </section>
      <nav className="mobile-step-list" aria-label="Form steps">
        {steps.map((label, index) => {
          const number = index + 1;
          const reachable = number <= highestStep;
          return (
            <button
              aria-current={step === number ? "step" : undefined}
              aria-label={`Go to step ${number}: ${label}`}
              className="step-button"
              disabled={!reachable}
              key={label}
              onClick={() => goToStep(number)}
              type="button"
            >
              <span className={`step-number${step === number ? " is-active" : ""}`}>{number}</span>
            </button>
          );
        })}
      </nav>
    </main>
  );
}
