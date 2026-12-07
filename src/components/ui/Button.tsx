import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "mini";
const CLS: Record<Variant, string> = {
  primary: "btn",
  ghost: "ghost",
  mini: "mini",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`${CLS[variant]} ${className}`.trim()}
      {...rest}
    />
  );
}
