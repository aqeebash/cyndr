import appIcon from '../../assets/icons/icon.png';

interface AppLogoProps {
  className?: string;
}

/** The Cyndr mark, shared by the desktop rail and the compact mobile header. */
export function AppLogo({ className = 'h-5 w-5' }: AppLogoProps) {
  return (
    <img
      src={appIcon}
      alt=""
      aria-hidden="true"
      className={`${className} shrink-0 rounded-md object-contain`}
    />
  );
}
