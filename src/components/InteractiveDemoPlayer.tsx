import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pause, Play, ArrowRight } from 'lucide-react';

interface InteractiveDemoPlayerProps {
  onTryNow: () => void;
}

const SCENES = [
  {
    id: 0,
    title: '1. Drop Lease Locally',
    caption: 'Raw lease stays inside your browser — zero network upload.',
    badge: 'ON-DEVICE ONLY',
  },
  {
    id: 1,
    title: '2. Two-Layer Redaction',
    caption: 'Gemini Nano + Regex sweep removes names, SSNs, phones & addresses.',
    badge: 'NANO + REGEX',
  },
  {
    id: 2,
    title: '3. Approve Before Send',
    caption: 'Inspect the exact compact JSON facts & click Approve before cloud call.',
    badge: 'ZERO-LEAK AUDIT',
  },
  {
    id: 3,
    title: '4. Grounded Flags + Voice',
    caption: 'Plain-language flags, landlord questions & slow-paced EN/ES/FR audio.',
    badge: 'FIREBASE AI LOGIC',
  },
];

const SCENE_DURATION_MS = 3800;

/**
 * Lightweight, 60fps pure-SVG animated demo player (zero video decoding lag).
 */
export function InteractiveDemoPlayer({ onTryNow }: InteractiveDemoPlayerProps) {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % SCENES.length);
    }, SCENE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentScene = SCENES[sceneIndex];

  return (
    <section id="demo-video" className="bg-[#F7F7F7] py-16 md:py-22 border-t border-black/[0.04]">
      <div className="mx-auto max-w-[1060px] px-5 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold tracking-[0.1em] uppercase text-[#0B9E83]">
            Interactive 15-Second Walkthrough
          </p>
          <h2
            className="mt-2 font-editorial text-[28px] sm:text-[38px] font-bold text-[#4A4A4A] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            See how PrivLens protects your lease in real time
          </h2>
          <p className="mt-3 text-[15px] text-[#636363]">
            Watch the two-layer on-device privacy firewall in action before signing in to scan your
            own lease.
          </p>
        </div>

        {/* Crisp Lemonade Elevated SVG Video Frame */}
        <div className="lemonade-card rounded-2xl overflow-hidden bg-white">
          {/* Top Browser Window Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-[#FAFAFA] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E0E0E0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E0E0E0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E0E0E0]" />
              <span className="ml-2 text-xs font-semibold text-[#7A7A7A]">
                privlens.app/lease-check · {currentScene.badge}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause demo walkthrough' : 'Play demo walkthrough'}
              className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.1] bg-white px-3 py-1.5 text-xs font-bold text-[#4A4A4A] hover:border-[#FF0083] hover:text-[#FF0083] transition-colors"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Play
                </>
              )}
            </button>
          </div>

          {/* 60fps Pure SVG Animated Viewport */}
          <div
            className="relative aspect-[16/9] w-full bg-white overflow-hidden"
            data-testid="svg-demo-player"
          >
            <AnimatePresence mode="wait">
              {sceneIndex === 0 && (
                <motion.svg
                  key="scene-0"
                  viewBox="0 0 960 540"
                  fill="none"
                  className="h-full w-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  role="img"
                  aria-label="Scene 1: Pasting a rental lease stays locally inside your browser"
                >
                  <rect width="960" height="540" fill="#FFFFFF" />
                  {/* Subtle grid backdrop */}
                  <rect x="64" y="42" width="832" height="456" rx="18" fill="#FAFAFA" stroke="#E8E8E8" strokeWidth="2" />

                  {/* Document sliding in */}
                  <motion.g
                    initial={{ y: 26, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <rect x="120" y="96" width="520" height="348" rx="14" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
                    <text x="152" y="138" fill="#4A4A4A" fontSize="16" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                      APARTMENT RENTAL CONTRACT
                    </text>
                    <text x="152" y="178" fill="#636363" fontSize="15" fontFamily="JetBrains Mono, monospace">
                      Landlord: Apex Urban Properties Inc.
                    </text>
                    <text x="152" y="212" fill="#636363" fontSize="15" fontFamily="JetBrains Mono, monospace">
                      Tenant: Priya Patel
                    </text>
                    <text x="152" y="246" fill="#636363" fontSize="15" fontFamily="JetBrains Mono, monospace">
                      Tenant SSN: 555-01-4829
                    </text>
                    <text x="152" y="280" fill="#636363" fontSize="15" fontFamily="JetBrains Mono, monospace">
                      Address: 1840 Sunset Terrace, Unit 14C
                    </text>
                    <line x1="152" y1="312" x2="604" y2="312" stroke="#EEEEEE" strokeWidth="2" />
                    <text x="152" y="346" fill="#4A4A4A" fontSize="14" fontFamily="Plus Jakarta Sans, sans-serif">
                      Section 1. Monthly rent is $2,400 with 0-day grace period.
                    </text>
                    <text x="152" y="374" fill="#4A4A4A" fontSize="14" fontFamily="Plus Jakarta Sans, sans-serif">
                      Late fee of 12% ($288) applies immediately after 5 PM.
                    </text>
                  </motion.g>

                  {/* Right Side Local Browser Shield */}
                  <motion.g
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.25 }}
                  >
                    <rect x="676" y="140" width="180" height="236" rx="16" fill="#EBFBF7" stroke="#14D8B4" strokeWidth="2" />
                    <circle cx="766" cy="212" r="34" fill="#14D8B4" />
                    <path d="M752 212L762 222L782 200" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    <text x="766" y="276" textAnchor="middle" fill="#0A6E5C" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      100% LOCAL
                    </text>
                    <text x="766" y="302" textAnchor="middle" fill="#2B7A6C" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
                      0 bytes uploaded
                    </text>
                    <text x="766" y="324" textAnchor="middle" fill="#2B7A6C" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
                      to any server
                    </text>
                  </motion.g>
                </motion.svg>
              )}

              {sceneIndex === 1 && (
                <motion.svg
                  key="scene-1"
                  viewBox="0 0 960 540"
                  fill="none"
                  className="h-full w-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  role="img"
                  aria-label="Scene 2: On-device Gemini Nano and deterministic Regex redact personal details inline"
                >
                  <rect width="960" height="540" fill="#FFFFFF" />
                  <rect x="64" y="42" width="832" height="456" rx="18" fill="#FAFAFA" stroke="#E8E8E8" strokeWidth="2" />

                  <rect x="130" y="92" width="700" height="356" rx="14" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
                  <text x="164" y="136" fill="#0B9E83" fontSize="13" fontWeight="800" letterSpacing="1" fontFamily="Plus Jakarta Sans, sans-serif">
                    STAGE 1 · GEMINI NANO (ONLY_ON_DEVICE) + REGEX PASS
                  </text>

                  {/* Redacted Lines Popping In */}
                  <text x="164" y="186" fill="#4A4A4A" fontSize="16" fontFamily="Plus Jakarta Sans, sans-serif">Landlord:</text>
                  <motion.g initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 }}>
                    <rect x="252" y="164" width="118" height="30" rx="6" fill="#14D8B4" fillOpacity="0.2" />
                    <text x="311" y="185" textAnchor="middle" fill="#0A7D68" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">[NAME_1]</text>
                  </motion.g>

                  <text x="164" y="234" fill="#4A4A4A" fontSize="16" fontFamily="Plus Jakarta Sans, sans-serif">Tenant:</text>
                  <motion.g initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 }}>
                    <rect x="252" y="212" width="118" height="30" rx="6" fill="#14D8B4" fillOpacity="0.2" />
                    <text x="311" y="233" textAnchor="middle" fill="#0A7D68" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">[NAME_2]</text>
                  </motion.g>

                  <text x="164" y="282" fill="#4A4A4A" fontSize="16" fontFamily="Plus Jakarta Sans, sans-serif">Tenant SSN:</text>
                  <motion.g initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.45 }}>
                    <rect x="268" y="260" width="106" height="30" rx="6" fill="#FF0083" fillOpacity="0.16" />
                    <text x="321" y="281" textAnchor="middle" fill="#C40065" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">[SSN_1]</text>
                  </motion.g>

                  <text x="164" y="330" fill="#4A4A4A" fontSize="16" fontFamily="Plus Jakarta Sans, sans-serif">Property Address:</text>
                  <motion.g initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.6 }}>
                    <rect x="314" y="308" width="144" height="30" rx="6" fill="#14D8B4" fillOpacity="0.2" />
                    <text x="386" y="329" textAnchor="middle" fill="#0A7D68" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">[ADDRESS_1]</text>
                  </motion.g>

                  <text x="164" y="378" fill="#4A4A4A" fontSize="16" fontFamily="Plus Jakarta Sans, sans-serif">Bank Account:</text>
                  <motion.g initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.75 }}>
                    <rect x="288" y="356" width="142" height="30" rx="6" fill="#FF0083" fillOpacity="0.16" />
                    <text x="359" y="377" textAnchor="middle" fill="#C40065" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">[ACCOUNT_1]</text>
                  </motion.g>

                  {/* Smooth Mint Scanner Beam (transform-only GPU animation) */}
                  <motion.rect
                    x="132"
                    y="150"
                    width="696"
                    height="4"
                    rx="2"
                    fill="#14D8B4"
                    initial={{ y: 0, opacity: 0.9 }}
                    animate={{ y: 245, opacity: [0.9, 0.9, 0] }}
                    transition={{ duration: 1.8, ease: 'easeInOut' }}
                  />

                  <text x="640" y="254" fill="#636363" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                    8 PII items masked
                  </text>
                  <text x="640" y="280" fill="#8C8C8C" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
                    Click any token to restore
                  </text>
                  <text x="640" y="302" fill="#8C8C8C" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
                    or add manual redactions
                  </text>
                </motion.svg>
              )}

              {sceneIndex === 2 && (
                <motion.svg
                  key="scene-2"
                  viewBox="0 0 960 540"
                  fill="none"
                  className="h-full w-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  role="img"
                  aria-label="Scene 3: Inspect the exact anonymized JSON payload and approve before sending"
                >
                  <rect width="960" height="540" fill="#FFFFFF" />
                  <rect x="64" y="42" width="832" height="456" rx="18" fill="#FAFAFA" stroke="#E8E8E8" strokeWidth="2" />

                  {/* JSON Card */}
                  <motion.g
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.45 }}
                  >
                    <rect x="116" y="88" width="440" height="364" rx="14" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
                    <text x="148" y="128" fill="#4A4A4A" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      Exact Payload Leaving Your Device
                    </text>
                    <rect x="148" y="144" width="376" height="278" rx="10" fill="#F8F8F8" stroke="#E6E6E6" strokeWidth="1.5" />
                    <text x="168" y="176" fill="#4A4A4A" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'{'}</text>
                    <text x="184" y="204" fill="#0B8F76" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'"monthlyRentUsd": 2400,'}</text>
                    <text x="184" y="232" fill="#0B8F76" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'"securityDepositUsd": 5400,'}</text>
                    <text x="184" y="260" fill="#C40065" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'"lateFeePercent": 12,'}</text>
                    <text x="184" y="288" fill="#C40065" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'"gracePeriodDays": 0,'}</text>
                    <text x="184" y="316" fill="#C40065" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'"entryNoticeHours": 0,'}</text>
                    <text x="184" y="344" fill="#4A4A4A" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'"piiCount": 0'}</text>
                    <text x="168" y="372" fill="#4A4A4A" fontSize="13.5" fontFamily="JetBrains Mono, monospace">{'}'}</text>
                  </motion.g>

                  {/* Right Approval Box */}
                  <motion.g
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.2 }}
                  >
                    <rect x="588" y="116" width="262" height="106" rx="14" fill="#EBFBF7" stroke="#14D8B4" strokeWidth="2" />
                    <text x="616" y="156" fill="#0A6E5C" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      ✓ Zero-Leak Audit Passed
                    </text>
                    <text x="616" y="184" fill="#2B7A6C" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
                      0 names, 0 SSNs, 0 addresses
                    </text>

                    {/* Magenta Approve CTA with press animation */}
                    <motion.g
                      animate={{ scale: [1, 1, 0.96, 1] }}
                      transition={{ duration: 1.6, delay: 0.7 }}
                    >
                      <rect x="588" y="256" width="262" height="58" rx="10" fill="#FF0083" />
                      <text x="719" y="290" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="800" letterSpacing="0.8" fontFamily="Plus Jakarta Sans, sans-serif">
                        APPROVE &amp; ANALYZE
                      </text>
                    </motion.g>

                    <rect x="588" y="330" width="262" height="44" rx="10" fill="#FFFFFF" stroke="#D4D4D4" strokeWidth="1.5" />
                    <text x="719" y="357" textAnchor="middle" fill="#4A4A4A" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                      Or Stay 100% On-Device
                    </text>
                  </motion.g>
                </motion.svg>
              )}

              {sceneIndex === 3 && (
                <motion.svg
                  key="scene-3"
                  viewBox="0 0 960 540"
                  fill="none"
                  className="h-full w-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  role="img"
                  aria-label="Scene 4: Grounded Things to Check flags with landlord questions and per-clause audio"
                >
                  <rect width="960" height="540" fill="#FFFFFF" />
                  <rect x="64" y="42" width="832" height="456" rx="18" fill="#FAFAFA" stroke="#E8E8E8" strokeWidth="2" />

                  {/* Grounded Flag Card */}
                  <motion.g
                    initial={{ y: 18, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.45 }}
                  >
                    <rect x="118" y="88" width="724" height="364" rx="16" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
                    <text x="154" y="130" fill="#D1006B" fontSize="13" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      HIGH ATTENTION · SECTION 1 · NOT LEGAL ADVICE
                    </text>
                    <text x="154" y="166" fill="#4A4A4A" fontSize="22" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      High late fee (12%) &amp; no grace period
                    </text>
                    <text x="154" y="198" fill="#636363" fontSize="14.5" fontFamily="Plus Jakarta Sans, sans-serif">
                      Missing the due date by even a few hours triggers a $288 penalty.
                    </text>

                    {/* Grounded Quote */}
                    <rect x="154" y="220" width="652" height="62" rx="10" fill="#F7F7F7" />
                    <text x="174" y="246" fill="#7A7A7A" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                      QUOTED FROM YOUR LEASE (SECTION 1):
                    </text>
                    <text x="174" y="268" fill="#555555" fontSize="13" fontStyle="italic" fontFamily="Plus Jakarta Sans, sans-serif">
                      &ldquo;Monthly rent is $2,400 with no grace period... immediate late fee of 12% ($288)...&rdquo;
                    </text>

                    {/* Landlord Question */}
                    <rect x="154" y="302" width="652" height="72" rx="10" fill="#F2FDFB" stroke="#14D8B4" strokeWidth="1.5" />
                    <text x="174" y="328" fill="#0B8F76" fontSize="12" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      WHAT TO ASK YOUR LANDLORD
                    </text>
                    <text x="174" y="354" fill="#2F4F48" fontSize="14" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                      &ldquo;Could we add a 5-day grace period and cap the late fee at 5% before I sign?&rdquo;
                    </text>

                    {/* Animated Audio Bars */}
                    <rect x="614" y="114" width="192" height="40" rx="8" fill="#FF0083" />
                    <text x="642" y="139" fill="#FFFFFF" fontSize="12.5" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                      Playing (0.78x)
                    </text>
                    {[0, 1, 2, 3].map((bar) => (
                      <motion.rect
                        key={bar}
                        x={754 + bar * 9}
                        y="126"
                        width="4"
                        height="16"
                        rx="2"
                        fill="#FFFFFF"
                        animate={{ scaleY: [0.4, 1.15, 0.5, 1] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.8,
                          delay: bar * 0.14,
                        }}
                      />
                    ))}

                    <text x="154" y="416" fill="#7A7A7A" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                      Available in English · Español · Français · Export .txt &amp; Print PDF
                    </text>
                  </motion.g>
                </motion.svg>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Scene Selector Tabs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-black/[0.06] bg-white">
            {SCENES.map((scene) => {
              const active = scene.id === sceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setSceneIndex(scene.id);
                    setIsPlaying(false);
                  }}
                  className={`cursor-pointer p-4 text-left transition-colors border-b-2 ${
                    active
                      ? 'border-[#FF0083] bg-[#FFF7FB]'
                      : 'border-transparent hover:bg-[#FAFAFA]'
                  }`}
                >
                  <p
                    className={`text-xs font-extrabold ${
                      active ? 'text-[#FF0083]' : 'text-[#4A4A4A]'
                    }`}
                  >
                    {scene.title}
                  </p>
                  <p className="mt-1 text-[12px] text-[#6E6E6E] leading-snug">{scene.caption}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* CTA right below demo video */}
        <div className="mt-9 text-center">
          <button
            type="button"
            onClick={onTryNow}
            className="btn-magenta inline-flex items-center gap-2 cursor-pointer rounded-md px-9 py-4 text-xs font-extrabold uppercase tracking-[0.08em]"
          >
            Try PrivLens With Your Lease
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
