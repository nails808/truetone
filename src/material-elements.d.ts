import type * as React from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "md-filled-button": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        disabled?: boolean;
        type?: "button" | "submit" | "reset";
        href?: string;
        download?: string;
        trailingIcon?: boolean;
      };
      "md-outlined-button": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        disabled?: boolean;
        type?: "button" | "submit" | "reset";
        href?: string;
        download?: string;
      };
      "md-text-button": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        disabled?: boolean;
        type?: "button" | "submit" | "reset";
        href?: string;
        download?: string;
      };
      "md-icon-button": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        type?: "button" | "submit" | "reset";
        disabled?: boolean;
        toggle?: boolean;
        selected?: boolean;
      };
      "md-switch": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        selected?: boolean;
        disabled?: boolean;
        icons?: boolean;
        value?: string;
      };
      "md-slider": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        min?: number;
        max?: number;
        step?: number;
        value?: number;
        disabled?: boolean;
        labeled?: boolean;
        ticks?: boolean;
        valueLabel?: string;
        "aria-label"?: string;
      };
      "md-radio": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        checked?: boolean;
        disabled?: boolean;
        name?: string;
        value?: string;
      };
      "md-linear-progress": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        value?: number;
        max?: number;
        indeterminate?: boolean;
        "aria-label"?: string;
      };
      "md-outlined-select": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        label?: string;
        value?: string;
        disabled?: boolean;
      };
      "md-select-option": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        class?: string;
        value?: string;
        headline?: string;
        selected?: boolean;
      };
    }
  }
}
