interface EchoesLogoProps {
  className?: string;
  priority?: boolean;
}

/**
 * Renders public/assets/echoes-logo.PNG untouched (never redrawn or recoloured),
 * while cropping away only the empty transparent canvas margin around the artwork
 * (measured visible artwork sits at x: 18.7%..81.5%, y: 34.0%..68.8% of 1500x1350).
 */
export function EchoesLogo({ className = '', priority = false }: EchoesLogoProps) {
  return (
    <div
      className={`relative mx-auto w-full aspect-[191/100] overflow-hidden select-none ${className}`}
    >
      <img
        src="/assets/echoes-logo.PNG"
        alt="Echoes of Gratitude"
        width={1500}
        height={1350}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={false}
        className="pointer-events-none absolute left-1/2 top-1/2 w-[149.25%] max-w-none -translate-x-[50.1%] -translate-y-[51.4%]"
      />
    </div>
  );
}
