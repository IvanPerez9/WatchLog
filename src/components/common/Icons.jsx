import React from 'react';

const IconBase = ({ size = 24, className = '', children, ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    focusable="false"
    aria-hidden={props['aria-hidden'] ?? true}
    {...props}
  >
    {children}
  </svg>
);

export const FilmIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M7.5 5v14M16.5 5v14" />
    <path d="M4 9h3.5M4 15h3.5M16.5 9H20M16.5 15H20" />
    <circle cx="12" cy="12" r="2.2" />
  </IconBase>
);

export const SeriesIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <rect x="3" y="7" width="18" height="13" rx="3" />
    <path d="M8.5 3l3.5 3.5L15.5 3" />
    <path d="M8.5 12.5h.01M15.5 12.5h.01" strokeWidth="2.5" />
    <path d="M9 16.5h6" />
  </IconBase>
);

export const BookIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M12 6c-2-1.5-4.5-2-7-1.5v12c2.5-.5 5 0 7 1.5 2-1.5 4.5-2 7-1.5v-12C16.5 4 14 4.5 12 6Z" />
    <path d="M12 6v12" />
    <path d="M15.5 8.5v4" />
  </IconBase>
);

export const PlusIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M12 5v14M5 12h14" />
  </IconBase>
);

export const DownloadIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M12 4v11" />
    <path d="M8 11l4 4 4-4" />
    <path d="M5 19h14" />
  </IconBase>
);

export const MetadataIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M4.5 17.5l4.5-4.5 3 3 3-2.5 4.5 4" />
  </IconBase>
);

export const BarcodeIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M4 6v12M6.5 6v12M10 6v12M12.5 6v12M16 6v12M18 6v12M20 6v12" />
  </IconBase>
);

export const LogoutIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
    <path d="M15 8l4 4-4 4" />
    <path d="M19 12H9" />
  </IconBase>
);

export const NoResultsIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
    <path d="M8.5 8.5l4 4M12.5 8.5l-4 4" />
  </IconBase>
);

export const SpinnerIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M12 3a9 9 0 0 1 9 9" strokeWidth="2.2" />
    <circle cx="12" cy="3" r="1.2" fill="currentColor" stroke="none" />
  </IconBase>
);

export const SearchIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </IconBase>
);

export const StarIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" />
  </IconBase>
);

export const CloseIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </IconBase>
);

export const SortIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M8 4v16M8 20l-3-3M8 20l3-3" />
    <path d="M16 20V4M16 4l-3 3M16 4l3 3" />
  </IconBase>
);

export const CheckCircleIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l2.7 2.7L16 9.5" />
  </IconBase>
);

export const AlertIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M12 4.5L3.5 19h17L12 4.5Z" />
    <path d="M12 10v4" />
    <circle cx="12" cy="16.5" r=".9" fill="currentColor" stroke="none" />
  </IconBase>
);

export const TrashIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M5 7h14" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    <path d="M7 7l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12" />
    <path d="M10 11v5M14 11v5" />
  </IconBase>
);

export const RetryIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M4 12a8 8 0 1 1 2.3 5.7" />
    <path d="M4 18.5V13h5.5" />
  </IconBase>
);

export const JsonFileIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M6 3h8l4 4v14H6V3Z" />
    <path d="M14 3v4h4" />
    <path d="M10.5 11.5c-1 0-1 1-1 2s0 1-1 1c1 0 1 .5 1 1.5s0 2 1 2" />
    <path d="M13.5 11.5c1 0 1 1 1 2s0 1 1 1c-1 0-1 .5-1 1.5s0 2-1 2" />
  </IconBase>
);

export const SheetFileIcon = ({ className, ...props }) => (
  <IconBase className={className} {...props}>
    <path d="M6 3h8l4 4v14H6V3Z" />
    <path d="M14 3v4h4" />
    <path d="M9 12h8M9 15h8M12.5 12v6" />
  </IconBase>
);
