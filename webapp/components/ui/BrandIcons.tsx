import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

export function GitHubIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

/** Simplified Terraform-style glyph (four parallelograms). */
export function TerraformIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M8.6 3.4 14 6.5v6.2L8.6 9.6z" fill="currentColor" />
      <path d="M14.6 6.5 20 3.4v6.2l-5.4 3.1z" fill="currentColor" opacity=".7" />
      <path d="M2.6 0v6.2L8 9.3V3.1z" fill="currentColor" />
      <path d="M8.6 10.4 14 13.5v6.2l-5.4-3.1z" fill="currentColor" />
    </svg>
  );
}

/** Generic Terragrunt-style glyph (stacked layers). */
export function TerragruntIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3 3 7.5l9 4.5 9-4.5z" fill="currentColor" fillOpacity=".25" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </svg>
  );
}

export function AwsIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M4 15.5c4.5 3 11.5 3 16 0" />
      <path d="m17.5 14.8 2.6.6-.5 2.6" />
      <text x="12" y="11.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor" stroke="none" fontFamily="system-ui, sans-serif">
        aws
      </text>
    </svg>
  );
}

export function AzureIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M9.6 3h5.1L9.4 20.6a1 1 0 0 1-.95.68H3.4a.9.9 0 0 1-.85-1.2z" opacity=".85" />
      <path d="M16.9 14.6H8.7a.4.4 0 0 0-.28.7l5.3 4.95a1.2 1.2 0 0 0 .83.33h6.04z" />
      <path d="M14.7 3a1 1 0 0 1 .95.68l5.8 16.4a.9.9 0 0 1-.85 1.2h-5.6L9.6 3z" opacity=".55" />
    </svg>
  );
}
