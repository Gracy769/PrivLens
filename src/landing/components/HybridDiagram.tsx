import React from 'react';
import { motion } from 'motion/react';

interface HybridDiagramProps {
  progress: number;
  reducedMotion: boolean;
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

export function HybridDiagram({ progress, reducedMotion }: HybridDiagramProps) {
  const p = reducedMotion ? 1 : progress;

  // Ordered draw beats matching real data movement:
  // 1. Browser nodes light up -> 2. Approved facts cross dashed boundary -> 3. Cloud model + App Check -> 4. Explanation + audio return -> 5. Optional local storage
  const browserOpacity = clamp01(p / 0.22);
  const forwardPath = clamp01((p - 0.18) / 0.24);
  const cloudOpacity = clamp01((p - 0.36) / 0.2);
  const returnPath = clamp01((p - 0.54) / 0.24);
  const storageOpacity = clamp01((p - 0.72) / 0.2);

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 880 390"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        role="img"
        aria-label="Hybrid AI diagram: Your browser runs Gemini Nano, pattern checks, and redaction locally, sends only approved facts across the boundary to Gemini via Firebase AI Logic protected by App Check, and returns plain-language explanations and audio."
      >
        {/* Soft background zones */}
        <rect
          x="18"
          y="20"
          width="380"
          height="350"
          rx="24"
          fill="#F0FBF8"
          stroke="#00A88A"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <rect
          x="482"
          y="20"
          width="380"
          height="350"
          rx="24"
          fill="#FFF4FA"
          stroke="#FF0083"
          strokeOpacity="0.24"
          strokeWidth="1.5"
        />

        {/* Center dashed privacy boundary */}
        <line
          x1="440"
          y1="26"
          x2="440"
          y2="364"
          stroke="#6B6B6B"
          strokeWidth="2"
          strokeDasharray="7 7"
          strokeOpacity="0.55"
        />
        <rect x="389" y="176" width="102" height="28" rx="14" fill="#FFFFFF" stroke="#D6D3D1" />
        <text
          x="440"
          y="194"
          textAnchor="middle"
          fill="#4A4A4A"
          fontSize="11"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Approval wall
        </text>

        {/* Zone titles */}
        <text
          x="46"
          y="56"
          fill="#007B65"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Your browser
        </text>
        <text
          x="510"
          y="56"
          fill="#C20064"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Cloud (only after approval)
        </text>

        {/* DEVICE-SIDE NODES (Teal) */}
        <g style={{ opacity: 0.25 + browserOpacity * 0.75 }}>
          <rect
            x="46"
            y="82"
            width="324"
            height="140"
            rx="16"
            fill="#FFFFFF"
            stroke="#00A88A"
            strokeWidth="2"
          />
          <circle cx="72" cy="112" r="6" fill="#00A88A" />
          <text
            x="90"
            y="117"
            fill="#2B2B2B"
            fontSize="15"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Gemini Nano (on-device)
          </text>
          <circle cx="72" cy="148" r="6" fill="#00A88A" />
          <text
            x="90"
            y="153"
            fill="#2B2B2B"
            fontSize="15"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Pattern check (regex)
          </text>
          <circle cx="72" cy="184" r="6" fill="#00A88A" />
          <text
            x="90"
            y="189"
            fill="#2B2B2B"
            fontSize="15"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Redaction and approval preview
          </text>
        </g>

        {/* Optional Local Storage node */}
        <g style={{ opacity: 0.25 + storageOpacity * 0.75 }}>
          <rect
            x="46"
            y="264"
            width="324"
            height="76"
            rx="16"
            fill="#FFFFFF"
            stroke="#00A88A"
            strokeWidth="1.6"
            strokeDasharray="5 4"
          />
          <text
            x="70"
            y="297"
            fill="#2B2B2B"
            fontSize="14"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Local storage (optional, opt-in)
          </text>
          <text
            x="70"
            y="320"
            fill="#6B6B6B"
            fontSize="12.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Anonymized summaries only. Wipe anytime.
          </text>
        </g>

        {/* CLOUD-SIDE NODES (Pink) */}
        <g style={{ opacity: 0.25 + cloudOpacity * 0.75 }}>
          <rect
            x="510"
            y="82"
            width="324"
            height="140"
            rx="16"
            fill="#FFFFFF"
            stroke="#FF0083"
            strokeWidth="2"
          />
          <circle cx="536" cy="116" r="6" fill="#FF0083" />
          <text
            x="554"
            y="121"
            fill="#2B2B2B"
            fontSize="15"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Gemini model
          </text>
          <text
            x="554"
            y="146"
            fill="#6B6B6B"
            fontSize="13.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            via Firebase AI Logic
          </text>
          <text
            x="554"
            y="186"
            fill="#2B2B2B"
            fontSize="13.5"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Plain-language breakdown + voice TTS
          </text>

          {/* App Check node */}
          <rect
            x="510"
            y="264"
            width="324"
            height="76"
            rx="16"
            fill="#FFFFFF"
            stroke="#FF0083"
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />
          <text
            x="534"
            y="297"
            fill="#2B2B2B"
            fontSize="14"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Firebase App Check
          </text>
          <text
            x="534"
            y="320"
            fill="#6B6B6B"
            fontSize="12.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Protects the cloud API from abuse
          </text>
        </g>

        {/* FORWARD ARROW: Approved facts only -> Cloud */}
        <motion.path
          d="M 370 132 C 415 132, 465 132, 504 132"
          stroke="#00A88A"
          strokeWidth="3"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: forwardPath }}
          transition={{ duration: reducedMotion ? 0 : 0.15 }}
        />
        <g style={{ opacity: forwardPath > 0.75 ? 1 : 0 }}>
          <path
            d="M 496 125 L 506 132 L 496 139"
            stroke="#00A88A"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g style={{ opacity: forwardPath > 0.25 ? 1 : 0 }}>
          <rect x="372" y="96" width="136" height="24" rx="12" fill="#FFFFFF" stroke="#00A88A" />
          <text
            x="440"
            y="112"
            textAnchor="middle"
            fill="#007B65"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Approved facts only
          </text>
        </g>

        {/* RETURN ARROW: Explanation + audio <- Cloud */}
        <motion.path
          d="M 510 212 C 465 236, 415 236, 376 212"
          stroke="#FF0083"
          strokeWidth="3"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: returnPath }}
          transition={{ duration: reducedMotion ? 0 : 0.15 }}
        />
        <g style={{ opacity: returnPath > 0.75 ? 1 : 0 }}>
          <path
            d="M 385 208 L 374 211 L 379 221"
            stroke="#FF0083"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g style={{ opacity: returnPath > 0.25 ? 1 : 0 }}>
          <rect x="368" y="238" width="144" height="24" rx="12" fill="#FFFFFF" stroke="#FF0083" />
          <text
            x="440"
            y="254"
            textAnchor="middle"
            fill="#C20064"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Explanation + audio
          </text>
        </g>
      </svg>
    </div>
  );
}
