/**
 * PhoneInput — a type-safe, extensible international phone number input.
 * String-in / string-out: `value`/`onChange` deal only in a plain phone
 * string (E.164-ish, e.g. "+256701234567"). Country detection, splitting,
 * and formatting all happen internally.
 */

import { useKeyboardKeypad } from "../../hooks/keypad";
import { AngleDoubleDownSolid, CheckSolid, Search1Solid } from "@lineiconshq/free-icons";
import Lineicons from "@lineiconshq/react-lineicons";
import React, {
    useState,
    useRef,
    useEffect,
    useMemo,
    useCallback,
    forwardRef,
} from "react";
import { createPortal } from "react-dom";

/* ------------------------------------------------------------------------------------------
 * 1. Base types — extend these, don't rewrite them
 * ---------------------------------------------------------------------------------------- */

export interface Country {
    iso2: string;
    name: string;
    dialCode: string;
    flag: string;
    maxLength?: number;
}

export interface CountryWithRegion extends Country {
    region: "Africa" | "Americas" | "Asia" | "Europe" | "Oceania" | "Middle East";
}

export interface PhoneInputProps<TCountry extends Country = Country> {
    countries?: TCountry[];
    /** Plain string value. Accepts "+2567...", "2567...", or bare national digits. */
    value?: string;
    /** Uncontrolled initial value, same format as `value`. */
    defaultValue?: string;
    defaultCountryIso2?: string;
    /** Fires with the new raw string value (E.164 formatted internally). */
    onChange?: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    error?: string;
    name?: string;
    id?: string;
    renderCountryRow?: (country: TCountry, selected: boolean) => React.ReactNode;
    renderTrigger?: (country: TCountry) => React.ReactNode;
    className?: string;
    inputClassName?: string;
    autoFocus?: boolean;
}

/* ------------------------------------------------------------------------------------------
 * 2. Default country data
 * ---------------------------------------------------------------------------------------- */

export const DEFAULT_COUNTRIES: Country[] = [
    { iso2: "UG", name: "Uganda", dialCode: "256", flag: "🇺🇬", maxLength: 9 },
    { iso2: "US", name: "United States", dialCode: "1", flag: "🇺🇸", maxLength: 10 },
    { iso2: "GB", name: "United Kingdom", dialCode: "44", flag: "🇬🇧", maxLength: 10 },
    { iso2: "KE", name: "Kenya", dialCode: "254", flag: "🇰🇪", maxLength: 9 },
    { iso2: "TZ", name: "Tanzania", dialCode: "255", flag: "🇹🇿", maxLength: 9 },
    { iso2: "RW", name: "Rwanda", dialCode: "250", flag: "🇷🇼", maxLength: 9 },
    { iso2: "NG", name: "Nigeria", dialCode: "234", flag: "🇳🇬", maxLength: 10 },
    { iso2: "GH", name: "Ghana", dialCode: "233", flag: "🇬🇭", maxLength: 9 },
    { iso2: "ZA", name: "South Africa", dialCode: "27", flag: "🇿🇦", maxLength: 9 },
    { iso2: "EG", name: "Egypt", dialCode: "20", flag: "🇪🇬", maxLength: 10 },
    { iso2: "ET", name: "Ethiopia", dialCode: "251", flag: "🇪🇹", maxLength: 9 },
    { iso2: "IN", name: "India", dialCode: "91", flag: "🇮🇳", maxLength: 10 },
    { iso2: "PK", name: "Pakistan", dialCode: "92", flag: "🇵🇰", maxLength: 10 },
    { iso2: "CN", name: "China", dialCode: "86", flag: "🇨🇳", maxLength: 11 },
    { iso2: "JP", name: "Japan", dialCode: "81", flag: "🇯🇵", maxLength: 10 },
    { iso2: "KR", name: "South Korea", dialCode: "82", flag: "🇰🇷", maxLength: 10 },
    { iso2: "AE", name: "United Arab Emirates", dialCode: "971", flag: "🇦🇪", maxLength: 9 },
    { iso2: "SA", name: "Saudi Arabia", dialCode: "966", flag: "🇸🇦", maxLength: 9 },
    { iso2: "FR", name: "France", dialCode: "33", flag: "🇫🇷", maxLength: 9 },
    { iso2: "DE", name: "Germany", dialCode: "49", flag: "🇩🇪", maxLength: 11 },
    { iso2: "ES", name: "Spain", dialCode: "34", flag: "🇪🇸", maxLength: 9 },
    { iso2: "IT", name: "Italy", dialCode: "39", flag: "🇮🇹", maxLength: 10 },
    { iso2: "NL", name: "Netherlands", dialCode: "31", flag: "🇳🇱", maxLength: 9 },
    { iso2: "PT", name: "Portugal", dialCode: "351", flag: "🇵🇹", maxLength: 9 },
    { iso2: "SE", name: "Sweden", dialCode: "46", flag: "🇸🇪", maxLength: 9 },
    { iso2: "CH", name: "Switzerland", dialCode: "41", flag: "🇨🇭", maxLength: 9 },
    { iso2: "BR", name: "Brazil", dialCode: "55", flag: "🇧🇷", maxLength: 11 },
    { iso2: "MX", name: "Mexico", dialCode: "52", flag: "🇲🇽", maxLength: 10 },
    { iso2: "CA", name: "Canada", dialCode: "1", flag: "🇨🇦", maxLength: 10 },
    { iso2: "AU", name: "Australia", dialCode: "61", flag: "🇦🇺", maxLength: 9 },
    { iso2: "NZ", name: "New Zealand", dialCode: "64", flag: "🇳🇿", maxLength: 9 },
];

/* ------------------------------------------------------------------------------------------
 * 3. Internal string <-> {country, national} formatting
 * ---------------------------------------------------------------------------------------- */

/** Parse a raw string into {country, national}. Longest dialCode match wins. */
function parsePhoneString<TCountry extends Country>(
    raw: string,
    countries: TCountry[],
    fallback: TCountry
): { country: TCountry; national: string } {
    const digits = raw.replace(/[^\d]/g, "");
    if (!digits) return { country: fallback, national: "" };

    const hadPlus = raw.trim().startsWith("+");
    const candidates = [...countries].sort((a, b) => b.dialCode.length - a.dialCode.length);

    if (hadPlus) {
        for (const c of candidates) {
            if (digits.startsWith(c.dialCode)) {
                return { country: c, national: digits.slice(c.dialCode.length) };
            }
        }
        return { country: fallback, national: digits };
    }

    // No leading '+': try matching dialCode prefix anyway (e.g. "256701...");
    // otherwise treat the whole thing as a national number under `fallback`.
    for (const c of candidates) {
        if (digits.startsWith(c.dialCode) && digits.length > c.dialCode.length) {
            return { country: c, national: digits.slice(c.dialCode.length) };
        }
    }
    return { country: fallback, national: digits };
}

function buildPhoneString(country: Country, national: string): string {
    const digits = national.replace(/\D/g, "");
    return digits ? `+${country.dialCode}${digits}` : "";
}

function useOutsideClick<T extends HTMLElement>(
    onOutside: () => void,
    // extra element that counts as "inside" (e.g. a dropdown portalled to <body>)
    ignore?: React.RefObject<HTMLElement | null>
) {
    const ref = useRef<T>(null);
    useEffect(() => {
        function handler(e: MouseEvent) {
            const target = e.target as Node;
            if (ignore?.current?.contains(target)) return;
            if (ref.current && !ref.current.contains(target)) onOutside();
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [onOutside]);
    return ref;
}

/* Flag image: emoji flags don't render on Windows (they show "UG"), so use
   flagcdn SVGs and fall back to the emoji only if the image fails. */
function Flag({ country, className = "" }: { country: Country; className?: string }) {
    const [failed, setFailed] = useState(false);
    if (failed) return <span className="leading-none">{country.flag}</span>;
    return (
        <img
            src={`https://flagcdn.com/${country.iso2.toLowerCase()}.svg`}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className={`h-4 w-6 shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.12)] ${className}`}
        />
    );
}

const DROPDOWN_MAX_H = 320; // px

/* ------------------------------------------------------------------------------------------
 * 4. The base component — generic over TCountry, string in/out
 * ---------------------------------------------------------------------------------------- */

function PhoneInputInner<TCountry extends Country = Country>(
    {
        countries = DEFAULT_COUNTRIES as TCountry[],
        value,
        defaultValue,
        defaultCountryIso2 = "UG",
        onChange,
        placeholder = "Phone number",
        disabled = false,
        error,
        name,
        id,
        renderCountryRow,
        renderTrigger,
        className = "",
        inputClassName = "",
        autoFocus = false,
    }: PhoneInputProps<TCountry>,
    forwardedRef: React.Ref<HTMLInputElement>
) {
    const isControlled = value !== undefined;
    const fallbackCountry = useMemo(
        () =>
            countries.find((c) => c.iso2 === defaultCountryIso2) ??
            countries[0],
        [countries, defaultCountryIso2]
    );

    // Internal state always stores {country, national}; the public surface is a string.
    const initialParsed = parsePhoneString(defaultValue ?? "", countries, fallbackCountry);
    const [internalCountry, setInternalCountry] = useState<TCountry>(initialParsed.country);
    const [internalNational, setInternalNational] = useState<string>(initialParsed.national);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");

    // When controlled, re-derive country/national from the incoming string each render.
    useEffect(() => {
        if (!isControlled) return;

        const parsed = parsePhoneString(
            value ?? "",
            countries,
            fallbackCountry
        );

        setInternalCountry(parsed.country);
        setInternalNational(parsed.national);
    }, [value, countries, isControlled, fallbackCountry]);

    const country = internalCountry;
    const nationalNumber = internalNational;
    const dropdownRef = useRef<HTMLDivElement>(null);
    const containerRef = useOutsideClick<HTMLDivElement>(() => {
        setOpen(false);
        setQuery("");
    }, dropdownRef);

    // The list is portalled to <body> (so cards with overflow, glass panels or
    // dialogs can't clip it or stack above it) and positioned at the field.
    const [dropdownPos, setDropdownPos] = useState<React.CSSProperties>({});
    useEffect(() => {
        if (!open) return;
        const place = () => {
            const r = containerRef.current?.getBoundingClientRect();
            if (!r) return;
            const width = Math.max(r.width, 288);
            const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
            const below = window.innerHeight - r.bottom;
            setDropdownPos(
                below >= DROPDOWN_MAX_H + 16 || below >= r.top
                    ? { top: r.bottom + 6, left, width }
                    : { bottom: window.innerHeight - r.top + 6, left, width }
            );
        };
        place();
        const onScroll = (e: Event) => {
            // scrolling the list itself is fine; scrolling the page closes it
            if (dropdownRef.current?.contains(e.target as Node)) return;
            setOpen(false);
            setQuery("");
        };
        window.addEventListener("resize", place);
        window.addEventListener("scroll", onScroll, true);
        return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", onScroll, true);
        };
    }, [open, containerRef]);

    const searchRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (open) searchRef.current?.focus();
    }, [open]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return countries;
        return countries.filter(
            (c) =>
                c.name.toLowerCase().includes(q) ||
                c.dialCode.includes(q) ||
                c.iso2.toLowerCase().includes(q)
        );
    }, [countries, query]);

    const emit = useCallback(
        (nextCountry: Country, nextNational: string) => {
            onChange?.(buildPhoneString(nextCountry, nextNational));
        },
        [onChange]
    );

    const selectCountry = (c: TCountry) => {
        // Always update the selected country immediately.
        setInternalCountry(c);

        setOpen(false);
        setQuery("");

        emit(c, nationalNumber);
    };

    const handleNumberChange = (raw: string) => {
        const cleaned = raw.replace(/[^\d\s-]/g, "");
        // strip a leading trunk "0" (e.g. "0701..." -> "701...") since the
        // country's dial code already implies it — common across many
        // countries' domestic dialing conventions, not just Uganda.
        const withoutTrunkZero = cleaned.replace(/^0+/, "");
        const capped = country.maxLength
            ? withoutTrunkZero.slice(0, country.maxLength + Math.ceil(country.maxLength / 3))
            : withoutTrunkZero;
        setInternalNational(capped);
        emit(country, capped);
    };

    const handleKeypadPress = (key: string) => {
        if (disabled) return;

        if (key === "⌫") {
            handleNumberChange(nationalNumber.slice(0, -1));
        } else if (key === "Clear") {
            handleNumberChange("");
        } else {
            handleNumberChange(nationalNumber + key);
        }
    };

    useKeyboardKeypad(handleKeypadPress, !disabled && !open)

    const formatNational = (digits: string) => {
        const groups = digits.match(/.{1,3}/g) ?? [];
        return groups.join(" ");
    };

    const keypadKeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"];

    return (
        <div className={`w-full ${className}`}>
            <div
                ref={containerRef}
                className={[
                    "relative flex  items-stretch rounded-lg border transition-[border-color,box-shadow] duration-300",
                    // always "focused": typing goes straight into this field
                    error ? "border-red-400 " : disabled ? "border-text/10" : "border-primary/70 ring-4 ring-primary/15",
                    disabled ? "cursor-not-allowed opacity-70" : "",
                ].join(" ")}
            >
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setOpen((o) => !o)}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    className={[
                        "flex shrink-0 items-center gap-1.5 rounded-l-xl px-3 py-2.5 h-16",
                        "disabled:hover:bg-transparent",
                        "border-r border-text/10 outline-none",
                    ].join(" ")}
                >
                    {renderTrigger ? (
                        renderTrigger(country)
                    ) : (
                        <>
                            <Flag country={country} />
                            <span className="text-base font-medium">+{country.dialCode}</span>
                        </>
                    )}
                    <Lineicons
                        icon={AngleDoubleDownSolid}
                        size={14}
                        className={`transition-transform ${open ? "rotate-180" : ""}`}
                    />
                </button>

                <div
                    className={[
                        "flex w-full min-w-0 items-center px-3 py-3  tracking-wide",
                        disabled ? "cursor-not-allowed" : "cursor-text",
                        inputClassName,
                    ].join(" ")}
                >
                    {nationalNumber && <span>{formatNational(nationalNumber)}</span>}
                    {/* the field is keypad / keyboard driven (no native input), so draw the caret */}
                    {!disabled && !open && (
                        // keyed on the value: restarting the animation keeps the caret
                        // solid while typing and blinking again once you pause
                        <span key={nationalNumber} aria-hidden="true" className="caret-blink ml-0.5 inline-block h-6 w-[2px] shrink-0 rounded-full bg-primary" />
                    )}
                    {!nationalNumber && <span className="ml-1 text-sm text-text/30">{placeholder}</span>}
                </div>

                {/* hidden field keeps this a real form control for name/id/autoFocus/refs */}
                <input
                    ref={forwardedRef}
                    id={id}
                    name={name}
                    type="hidden"
                    autoFocus={autoFocus}
                    value={buildPhoneString(country, nationalNumber)}
                    readOnly
                />

                {open && createPortal(
                    <div
                        ref={dropdownRef}
                        role="listbox"
                        style={dropdownPos}
                        className="fixed z-[110] overflow-hidden rounded-xl bg-elevated text-text shadow-2xl shadow-black/40"
                    >
                        <div className="flex items-center gap-2 border-b border-text/10 px-3 py-2">
                            <Lineicons icon={Search1Solid} size={14} />
                            <input
                                ref={searchRef}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search country or code"
                                className="w-full bg-transparent text-sm outline-none"
                            />
                        </div>
                        <ul className="max-h-64 overflow-y-auto overscroll-contain flex flex-col gap-0.5 p-1">
                            {filtered.length === 0 && (
                                <li className="px-3 py-4 text-center text-sm">No matches</li>
                            )}
                            {filtered.map((c) => {
                                const selected = c.iso2 === country.iso2;
                                return (
                                    <li key={c.iso2}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={selected}
                                            onClick={() => selectCountry(c)}
                                            className={[
                                                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left",
                                                "hover:bg-text/5",
                                                selected ? "text-primary font-medium" : "",
                                            ].join(" ")}
                                        >
                                            {renderCountryRow ? (
                                                renderCountryRow(c, selected)
                                            ) : (
                                                <>
                                                    <Flag country={c} />
                                                    <span className="flex-1 truncate">{c.name}</span>
                                                    <span className="text-xs">+{c.dialCode}</span>
                                                    {selected && (
                                                        <Lineicons icon={CheckSolid} size={14} className="text-primary" />
                                                    )}
                                                </>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>,
                    document.body
                )}
            </div>

            {/* keypad (desktop types on the keyboard instead) */}
            <div className="grid grid-cols-3 gap-3 w-full mt-3 md:hidden">
                {keypadKeys.map((key) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => handleKeypadPress(key)}
                        disabled={disabled}
                        className={[
                            "h-14 rounded-lg active:border-primary text-lg font-medium transition-all",
                            "border border-text/10 active:scale-95",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                        ].join(" ")}
                    >
                        {key}
                    </button>
                ))}
            </div>

            {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
        </div>
    );
}

export const PhoneInput = forwardRef(PhoneInputInner) as <TCountry extends Country = Country>(
    props: PhoneInputProps<TCountry> & { ref?: React.Ref<HTMLInputElement> }
) => React.ReactElement;

/* ------------------------------------------------------------------------------------------
 * 5. Composed variants — still string-based
 * ---------------------------------------------------------------------------------------- */

export interface LabeledPhoneInputProps<TCountry extends Country = Country>
    extends PhoneInputProps<TCountry> {
    label: string;
    required?: boolean;
}

export function LabeledPhoneInput<TCountry extends Country = Country>({
    label,
    required,
    id,
    ...rest
}: LabeledPhoneInputProps<TCountry>) {
    const inputId = id ?? `phone-${label.replace(/\s+/g, "-").toLowerCase()}`;
    return (
        <div className="w-full">
            <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>
            <PhoneInput id={inputId} {...rest} />
        </div>
    );
}

export function CompactPhoneInput<TCountry extends Country = Country>(
    props: PhoneInputProps<TCountry>
) {
    return (
        <PhoneInput
            {...props}
            className={`max-w-xs ${props.className ?? ""}`}
            inputClassName={`py-1.5 text-xs ${props.inputClassName ?? ""}`}
        />
    );
}

export default PhoneInput;