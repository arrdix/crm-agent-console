type IntegrationLogoProps = {
  name: string;
};

const logos: Record<string, { bg: string; letter: string }> = {
  WhatsApp: { bg: "#25D366", letter: "W" },
  OpenAI: { bg: "#10a37f", letter: "O" },
  Stripe: { bg: "#635BFF", letter: "S" },
  "Google Calendar": { bg: "#1a73e8", letter: "G" },
  Calendly: { bg: "#0069FF", letter: "C" },
  Zapier: { bg: "#FF4A00", letter: "Z" },
};

export function IntegrationLogo({ name }: IntegrationLogoProps) {
  const logo = logos[name] ?? { bg: "#2A2A2A", letter: name.charAt(0) };

  return (
    <span
      className="flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
      style={{ backgroundColor: logo.bg }}
      aria-hidden="true"
    >
      {logo.letter}
    </span>
  );
}
