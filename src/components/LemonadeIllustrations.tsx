import React from 'react';

/**
 * Crisp Lemonade-inspired architectural line-art SVG illustrations.
 * Charcoal 1.7px strokes (#4A4A4A), whisper-gray fills (#F3F3F3 / #E6E6E6),
 * white interiors, and restrained magenta (#FF0083) or mint (#14D8B4) highlights.
 */

export function HeroLeftApartmentIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 380 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft clouds */}
      <path
        d="M36 48C36 43 40 39 45 39C48 33 54 29 62 29C71 29 78 35 79 43C84 43 88 47 88 52C88 56 84 59 79 59H42C38 59 36 54 36 48Z"
        fill="#F4F4F4"
      />
      <path
        d="M276 70C276 65 280 61 285 61C288 56 293 53 300 53C308 53 314 58 315 65C319 65 323 68 323 73C323 77 319 79 314 79H282C278 79 276 75 276 70Z"
        fill="#F5F5F5"
      />

      {/* Faint background apartment skyline */}
      <rect x="206" y="102" width="84" height="160" rx="2" fill="#F7F7F7" stroke="#E0E0E0" strokeWidth="1.4" />
      <rect x="220" y="120" width="18" height="24" rx="1.5" fill="#FFFFFF" stroke="#E2E2E2" strokeWidth="1.2" />
      <rect x="250" y="120" width="18" height="24" rx="1.5" fill="#FFFFFF" stroke="#E2E2E2" strokeWidth="1.2" />
      <rect x="220" y="156" width="18" height="24" rx="1.5" fill="#FFFFFF" stroke="#E2E2E2" strokeWidth="1.2" />
      <rect x="250" y="156" width="18" height="24" rx="1.5" fill="#FFFFFF" stroke="#E2E2E2" strokeWidth="1.2" />
      <rect x="290" y="136" width="52" height="126" rx="2" fill="#F9F9F9" stroke="#E4E4E4" strokeWidth="1.3" />

      {/* Main Cozy House */}
      <path d="M18 122L116 38L214 122V262H18V122Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.9" strokeLinejoin="round" />
      {/* Double roof eaves */}
      <path d="M6 128L116 32L226 128" stroke="#4A4A4A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M116 38L214 122H199L116 51L33 122H18L116 38Z" fill="#F0F0F0" />

      {/* Arched Attic Window */}
      <path d="M88 124C88 108 100 96 116 96C132 96 144 108 144 124V133H88V124Z" fill="#F7F7F7" stroke="#4A4A4A" strokeWidth="1.7" />
      <line x1="116" y1="96" x2="116" y2="133" stroke="#4A4A4A" strokeWidth="1.4" />
      <line x1="88" y1="118" x2="144" y2="118" stroke="#4A4A4A" strokeWidth="1.4" />

      {/* Front Door + Peeking Cat + Porch Steps */}
      <rect x="56" y="166" width="56" height="80" rx="2" fill="#F7F7F7" stroke="#4A4A4A" strokeWidth="1.7" />
      <rect x="68" y="178" width="32" height="28" rx="1.5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.4" />
      <line x1="84" y1="178" x2="84" y2="206" stroke="#4A4A4A" strokeWidth="1.2" />
      <line x1="68" y1="192" x2="100" y2="192" stroke="#4A4A4A" strokeWidth="1.2" />
      {/* Cat peeking out of door flap */}
      <path d="M64 238V224L69 218L73 223H80L84 218L89 224V238" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="74" cy="229" r="1.2" fill="#4A4A4A" />
      <circle cx="80" cy="229" r="1.2" fill="#4A4A4A" />
      <path d="M76 232C77 233.5 78 233.5 79 232" stroke="#4A4A4A" strokeWidth="1.2" strokeLinecap="round" />
      {/* Porch Steps */}
      <rect x="50" y="246" width="68" height="8" rx="1.5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.6" />
      <rect x="44" y="254" width="80" height="8" rx="1.5" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.6" />

      {/* Side Arched Window with Flower Box */}
      <path d="M138 184C138 172 146 164 156 164C166 164 174 172 174 184V212H138V184Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.7" />
      <line x1="156" y1="164" x2="156" y2="212" stroke="#4A4A4A" strokeWidth="1.3" />
      <path d="M134 212H178L174 224H138L134 212Z" fill="#EFEFEF" stroke="#4A4A4A" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M144 212C144 206 150 203 155 207C159 202 167 204 168 212" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.4" strokeLinecap="round" />

      {/* Crisp Floating Lease Document Card with Mint Lock */}
      <g transform="translate(232, 150)">
        <rect x="4" y="6" width="104" height="112" rx="12" fill="#F0F0F0" />
        <rect x="0" y="0" width="104" height="112" rx="12" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.8" />
        <rect x="16" y="20" width="44" height="7" rx="3.5" fill="#E6E6E6" />
        <rect x="16" y="37" width="72" height="9" rx="3" fill="#14D8B4" fillOpacity="0.22" stroke="#14D8B4" strokeWidth="1.2" />
        <rect x="16" y="55" width="60" height="6" rx="3" fill="#ECECEC" />
        <rect x="16" y="70" width="72" height="9" rx="3" fill="#FF0083" fillOpacity="0.16" stroke="#FF0083" strokeWidth="1.2" />
        <rect x="16" y="89" width="48" height="6" rx="3" fill="#ECECEC" />
        <circle cx="88" cy="14" r="14" fill="#14D8B4" />
        <path d="M82.5 14.5L86.2 18.2L94 10.5" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Cozy bushes on left */}
      <path d="M12 262C12 250 22 244 31 249C36 244 45 247 46 254" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.7" strokeLinecap="round" />

      {/* Ground baseline */}
      <line x1="0" y1="262" x2="366" y2="262" stroke="#4A4A4A" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function HeroRightTenantIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle floating clouds */}
      <path
        d="M12 88C12 83 16 80 21 80C24 75 29 72 35 72C42 72 48 77 49 83C53 83 56 86 56 90C56 94 52 96 48 96H18C14 96 12 92 12 88Z"
        fill="#F4F4F4"
      />

      {/* Faint background apartment buildings (left, behind dog & bench) */}
      <rect x="26" y="132" width="72" height="130" rx="2" fill="#F7F7F7" stroke="#E2E2E2" strokeWidth="1.4" />
      <rect x="38" y="148" width="16" height="22" rx="1.5" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.2" />
      <rect x="64" y="148" width="16" height="22" rx="1.5" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.2" />
      <rect x="38" y="182" width="16" height="22" rx="1.5" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.2" />
      <rect x="64" y="182" width="16" height="22" rx="1.5" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.2" />

      <rect x="98" y="96" width="94" height="166" rx="2" fill="#F5F5F5" stroke="#DFDFDF" strokeWidth="1.4" />
      <rect x="114" y="114" width="22" height="24" rx="1.5" fill="#FFFFFF" stroke="#E4E4E4" strokeWidth="1.2" />
      <rect x="148" y="114" width="22" height="24" rx="1.5" fill="#FFFFFF" stroke="#E4E4E4" strokeWidth="1.2" />
      <rect x="114" y="150" width="22" height="24" rx="1.5" fill="#FFFFFF" stroke="#E4E4E4" strokeWidth="1.2" />
      {/* Soft faint bush behind dog */}
      <circle cx="84" cy="212" r="24" fill="#F1F1F1" stroke="#E4E4E4" strokeWidth="1.3" />
      <line x1="84" y1="220" x2="84" y2="262" stroke="#E0E0E0" strokeWidth="1.6" />

      {/* Main Right Cozy House with Chimney, Circular Attic Window & Porch */}
      {/* Chimney */}
      <rect x="234" y="48" width="16" height="38" fill="#F5F5F5" stroke="#4A4A4A" strokeWidth="1.7" strokeLinejoin="round" />
      {/* House Body */}
      <path d="M204 116L298 36L392 116V262H204V116Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.9" strokeLinejoin="round" />
      {/* Roof shading & double eaves */}
      <path d="M298 36L392 116H378L298 48L218 116H204L298 36Z" fill="#EFEFEF" />
      <path d="M192 122L298 30L400 116" stroke="#4A4A4A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      {/* Circular Attic Window */}
      <circle cx="298" cy="84" r="14" fill="#F7F7F7" stroke="#4A4A4A" strokeWidth="1.7" />
      <line x1="298" y1="70" x2="298" y2="98" stroke="#4A4A4A" strokeWidth="1.3" />
      <line x1="284" y1="84" x2="312" y2="84" stroke="#4A4A4A" strokeWidth="1.3" />
      {/* Upper & Side Windows */}
      <rect x="230" y="124" width="38" height="36" rx="2" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.6" />
      <line x1="249" y1="124" x2="249" y2="160" stroke="#4A4A4A" strokeWidth="1.2" />
      <line x1="230" y1="142" x2="268" y2="142" stroke="#4A4A4A" strokeWidth="1.2" />
      {/* Porch Doorway + Awning + Stairs */}
      <path d="M296 164H352V244H296V164Z" fill="#F8F8F8" stroke="#4A4A4A" strokeWidth="1.6" />
      <path d="M288 164C288 156 296 151 304 151H344C352 151 360 156 360 164H288Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="306" cy="208" r="2.2" fill="#4A4A4A" />
      {/* Porch Steps & Handrail */}
      <rect x="292" y="244" width="64" height="9" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.5" />
      <rect x="288" y="253" width="72" height="9" fill="#F0F0F0" stroke="#4A4A4A" strokeWidth="1.5" />
      <path d="M286 218L318 250" stroke="#4A4A4A" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="286" y1="218" x2="286" y2="262" stroke="#4A4A4A" strokeWidth="1.5" />

      {/* Fluffy Bushes behind bench */}
      <path
        d="M112 262C112 248 124 238 138 242C146 232 164 234 170 245C178 240 190 246 192 262H112Z"
        fill="#FFFFFF"
        stroke="#4A4A4A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M236 262C236 248 246 240 258 243C265 234 282 236 288 248C294 246 302 252 302 262H236Z"
        fill="#FFFFFF"
        stroke="#4A4A4A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* SLATTED WOODEN PARK BENCH */}
      <g>
        {/* Backrest slats */}
        <rect x="134" y="176" width="126" height="12" rx="2" fill="#F4F4F4" stroke="#4A4A4A" strokeWidth="1.7" />
        <rect x="134" y="193" width="126" height="12" rx="2" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.7" />
        {/* Bench back posts */}
        <line x1="150" y1="176" x2="150" y2="212" stroke="#4A4A4A" strokeWidth="1.6" />
        <line x1="244" y1="176" x2="244" y2="212" stroke="#4A4A4A" strokeWidth="1.6" />
        {/* Seat plank */}
        <rect x="128" y="212" width="138" height="11" rx="2.5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.8" />
        {/* Subtle wood grain accents */}
        <line x1="208" y1="182" x2="232" y2="182" stroke="#CFCFCF" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="214" y1="199" x2="244" y2="199" stroke="#CFCFCF" strokeWidth="1.3" strokeLinecap="round" />
        {/* Slanted sturdy bench legs */}
        <path d="M148 223L140 262H148L155 223Z" fill="#EFEFEF" stroke="#4A4A4A" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M242 223L250 262H242L235 223Z" fill="#EFEFEF" stroke="#4A4A4A" strokeWidth="1.7" strokeLinejoin="round" />
        {/* Inner crossbar */}
        <line x1="151" y1="234" x2="239" y2="234" stroke="#4A4A4A" strokeWidth="1.4" />
      </g>

      {/* FRIENDLY RENTER SITTING CROSS-LEGGED ON BENCH (Lemonade editorial anatomy) */}
      <g>
        {/* Grounded right trouser leg & sneaker (behind crossed leg) */}
        <path
          d="M168 212L157 254H172L180 216Z"
          fill="#EDEDED"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Grounded sneaker */}
        <path
          d="M156 254H174C178 254 181 257 181 261V262H153V258C153 255.5 154.5 254 156 254Z"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <line x1="153" y1="259" x2="181" y2="259" stroke="#4A4A4A" strokeWidth="1.2" />

        {/* Torso: Inner Tee + Open Casual Overshirt/Hoodie */}
        <path
          d="M162 152C162 146 168 144 176 144H188C196 144 202 148 204 156L208 206H158L162 152Z"
          fill="#F4F4F4"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Open jacket left & right front panels */}
        <path
          d="M162 152L173 147L170 206H156L162 152Z"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M192 147L204 152L208 206H188L192 147Z"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Crew neck collar */}
        <path d="M174 147C178 152 186 152 190 147" stroke="#4A4A4A" strokeWidth="1.5" strokeLinecap="round" />

        {/* Crossed left trouser leg resting smoothly over right knee */}
        <path
          d="M158 201C166 198 186 200 198 208C204 212 203 221 196 223L162 216C155 214 154 205 158 201Z"
          fill="#F2F2F2"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Crossed sneaker pointing slightly down-left */}
        <g transform="translate(174 206) rotate(24)">
          <path
            d="M0 4H18C23 4 27 8 27 12V14H0V4Z"
            fill="#FFFFFF"
            stroke="#4A4A4A"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <line x1="0" y1="11" x2="27" y2="11" stroke="#4A4A4A" strokeWidth="1.2" />
          <line x1="12" y1="4" x2="15" y2="8" stroke="#4A4A4A" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* Right arm raised holding smartphone */}
        <path
          d="M161 158L146 184L156 190L168 172"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Sleek tilted smartphone */}
        <g transform="translate(132 162) rotate(-14)">
          <rect x="0" y="0" width="15" height="24" rx="3.5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.7" />
          <circle cx="7.5" cy="11" r="2.8" fill="#14D8B4" />
        </g>
        {/* Hand gripping phone */}
        <circle cx="147" cy="180" r="4.2" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.6" />

        {/* Left arm resting casually with wristwatch */}
        <path
          d="M202 156C212 162 216 172 211 182L198 196L190 190L200 176"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Wristwatch band */}
        <rect x="194" y="185" width="7" height="5" rx="1.5" transform="rotate(36 194 185)" fill="#FF0083" stroke="#4A4A4A" strokeWidth="1.2" />
        {/* Relaxed left hand */}
        <circle cx="192" cy="195" r="4.2" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.6" />

        {/* Neck */}
        <rect x="178" y="139" width="8" height="9" rx="3" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.6" />

        {/* Head (smooth friendly silhouette) */}
        <path
          d="M166 126C166 116 173 111 182 111C191 111 196 117 196 127C196 136 190 143 181 143C172 143 166 136 166 126Z"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.8"
        />
        {/* Fluffy wavy hair swooping over forehead */}
        <path
          d="M164 123C161 116 166 106 175 106C179 102 189 102 194 108C200 110 202 118 198 125C194 121 191 117 186 117C180 117 174 122 164 123Z"
          fill="#F2F2F2"
          stroke="#4A4A4A"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Gentle minimalist face (looking slightly toward phone) */}
        <circle cx="174" cy="128" r="1.35" fill="#4A4A4A" />
        <circle cx="182" cy="128" r="1.35" fill="#4A4A4A" />
        <path d="M175 134.5C177 136.5 180 136.5 181.5 134.5" stroke="#4A4A4A" strokeWidth="1.4" strokeLinecap="round" />

        {/* Over-ear Headphones (clean Lemonade style) */}
        <path
          d="M166 112C170 101 188 100 196 111"
          stroke="#4A4A4A"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <rect x="190" y="121" width="9" height="15" rx="4.5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.7" />
        <line x1="194.5" y1="125" x2="194.5" y2="132" stroke="#D2D2D2" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* CUTE SCRUFFY TERRIER DOG SITTING UPRIGHT LOOKING UP AT THE RENTER */}
      <g transform="translate(56, 198)">
        {/* Perky wagging tail */}
        <path
          d="M16 48C8 46 4 39 7 32C11 32 14 37 18 41"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Seated body & rounded haunch */}
        <path
          d="M16 64C12 52 16 38 25 30L37 28C43 32 45 43 44 64H16Z"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Soft belly/haunch inner curve */}
        <path d="M22 50C28 48 31 54 31 64" stroke="#4A4A4A" strokeWidth="1.5" strokeLinecap="round" />
        {/* Front legs & neat paws planted on baseline */}
        <path d="M36 42V64H45C46 61 44 59 42 59" stroke="#4A4A4A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 64H28C29 61 27 59 25 59" stroke="#4A4A4A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        {/* Cute collar with tiny magenta tag */}
        <path d="M24 30C30 33 36 33 41 30" stroke="#4A4A4A" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="38" cy="34" r="2.2" fill="#FF0083" />
        {/* Scruffy Terrier Head tilted warmly upward toward renter */}
        <path
          d="M23 26C21 20 24 12 31 11L34 4L39 10C41 9 43 9 45 10L49 5L50 13C54 15 57 17 57 21C57 25 52 27 47 27C43 30 34 31 28 29C25 28 24 27 23 26Z"
          fill="#FFFFFF"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Subtle ear inner shade */}
        <path d="M34 8L37 12" stroke="#D0D0D0" strokeWidth="1.3" strokeLinecap="round" />
        {/* Bright eye & button nose */}
        <circle cx="44" cy="17" r="1.5" fill="#4A4A4A" />
        <circle cx="56.5" cy="19.5" r="2.1" fill="#4A4A4A" />
        {/* Cute little scruffy beard tuft */}
        <path d="M47 24L49 27M43 25L44 28" stroke="#4A4A4A" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* Pine tree peeking on far right edge */}
      <path
        d="M372 262L388 190L400 220V262H372Z"
        fill="#F4F4F4"
        stroke="#4A4A4A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Ground baseline */}
      <line x1="6" y1="262" x2="398" y2="262" stroke="#4A4A4A" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function DualDeviceFirewallIllustration({ className = '' }: { className?: string }) {
  return (
    <div className={`relative mx-auto max-w-3xl py-6 ${className}`}>
      <svg
        viewBox="0 0 780 390"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        role="img"
        aria-label="Two-stage privacy firewall diagram: Stage 1 redacts personal details on your device; Stage 2 sends only approved anonymized facts to the cloud."
      >
        {/* Left handwritten arrow */}
        <path
          d="M112 72C108 86 114 98 128 104"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M122 97L129 104L120 107"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Right handwritten arrow */}
        <path
          d="M652 72C656 88 648 100 632 106"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M639 99L631 106L640 109"
          stroke="#4A4A4A"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* LEFT DEVICE (On-Device Redaction) */}
        <g transform="translate(154, 48) rotate(-4)">
          {/* Soft shadow */}
          <rect x="8" y="10" width="198" height="312" rx="28" fill="#EDEDED" />
          {/* Phone shell */}
          <rect x="0" y="0" width="198" height="312" rx="28" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          <rect x="11" y="12" width="176" height="288" rx="20" fill="#FAFAFA" stroke="#E0E0E0" strokeWidth="1.4" />
          {/* Speaker notch */}
          <rect x="76" y="20" width="46" height="5" rx="2.5" fill="#E2E2E2" />

          {/* Bubble 1: Mint On-Device pill */}
          <rect x="26" y="54" width="146" height="38" rx="19" fill="#14D8B4" />
          <text x="99" y="77" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Gemini Nano Local
          </text>

          {/* Redacted snippet */}
          <rect x="24" y="110" width="150" height="86" rx="12" fill="#FFFFFF" stroke="#E6E6E6" strokeWidth="1.4" />
          <text x="36" y="132" fill="#636363" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">Tenant:</text>
          <rect x="78" y="119" width="68" height="18" rx="5" fill="#14D8B4" fillOpacity="0.2" />
          <text x="112" y="132" textAnchor="middle" fill="#0B8F76" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">[NAME_1]</text>

          <text x="36" y="158" fill="#636363" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">SSN:</text>
          <rect x="78" y="145" width="60" height="18" rx="5" fill="#FF0083" fillOpacity="0.14" />
          <text x="108" y="158" textAnchor="middle" fill="#C70067" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">[SSN_1]</text>

          <text x="36" y="182" fill="#636363" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">Addr:</text>
          <rect x="78" y="169" width="84" height="18" rx="5" fill="#14D8B4" fillOpacity="0.2" />
          <text x="120" y="182" textAnchor="middle" fill="#0B8F76" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">[ADDRESS_1]</text>

          {/* Progress bar */}
          <text x="99" y="226" textAnchor="middle" fill="#4A4A4A" fontSize="10" fontWeight="700" letterSpacing="1" fontFamily="Plus Jakarta Sans, sans-serif">
            ZERO PII LEAKED
          </text>
          <rect x="30" y="238" width="138" height="6" rx="3" fill="#EAEAEA" />
          <rect x="30" y="238" width="138" height="6" rx="3" fill="#14D8B4" />
          <rect x="52" y="256" width="94" height="24" rx="12" fill="#E9FAF6" />
          <text x="99" y="272" textAnchor="middle" fill="#0D9D83" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            100% On-Device
          </text>
        </g>

        {/* Center connection arrow */}
        <path
          d="M366 198H412"
          stroke="#4A4A4A"
          strokeWidth="2"
          strokeDasharray="5 5"
          strokeLinecap="round"
        />
        <path
          d="M405 191L414 198L405 205"
          stroke="#FF0083"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="390" y="180" textAnchor="middle" fill="#777777" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          JSON ONLY
        </text>

        {/* RIGHT DEVICE (Approved Facts -> Cloud Explanation) */}
        <g transform="translate(432, 36) rotate(4)">
          <rect x="8" y="10" width="198" height="312" rx="28" fill="#EDEDED" />
          <rect x="0" y="0" width="198" height="312" rx="28" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          <rect x="11" y="12" width="176" height="288" rx="20" fill="#FAFAFA" stroke="#E0E0E0" strokeWidth="1.4" />
          <rect x="76" y="20" width="46" height="5" rx="2.5" fill="#E2E2E2" />

          <text x="99" y="76" textAnchor="middle" fill="#8C8C8C" fontSize="10" fontWeight="700" letterSpacing="1.2" fontFamily="Plus Jakarta Sans, sans-serif">
            PAYLOAD APPROVED
          </text>

          {/* Big clear number + magenta check like Lemonade claim approved */}
          <text x="86" y="114" textAnchor="middle" fill="#4A4A4A" fontSize="28" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            5 Flags
          </text>
          <path
            d="M144 98L151 106L164 91"
            stroke="#FF0083"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Compact anonymized fact bars */}
          <rect x="28" y="136" width="142" height="54" rx="10" fill="#FFFFFF" stroke="#E6E6E6" strokeWidth="1.4" />
          <text x="40" y="156" fill="#4A4A4A" fontSize="10.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Late Fee: 12% (0-day grace)
          </text>
          <text x="40" y="174" fill="#7A7A7A" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Quoted from Section 1
          </text>

          {/* Ask landlord action */}
          <rect x="28" y="204" width="142" height="38" rx="8" fill="#FF0083" />
          <text x="99" y="227" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Read Aloud · EN / ES / FR
          </text>

          <rect x="48" y="258" width="102" height="10" rx="5" fill="#EBEBEB" />
          <rect x="64" y="274" width="70" height="8" rx="4" fill="#F2F2F2" />
        </g>
      </svg>

      {/* Tilted Handwritten Callouts */}
      <div className="pointer-events-none hidden md:block">
        <span className="font-hand absolute left-4 top-5 -rotate-12 text-xl font-semibold text-[#4A4A4A] leading-tight text-center">
          STAYS ON YOUR
          <br />
          DEVICE
        </span>
        <span className="font-hand absolute right-2 top-5 rotate-12 text-xl font-semibold text-[#4A4A4A] leading-tight text-center">
          YOU APPROVE
          <br />
          BEFORE SEND
        </span>
      </div>
    </div>
  );
}

export function LeaseCardIcon({ variant }: { variant: string }) {
  switch (variant) {
    case 'standard':
      return (
        <svg viewBox="0 0 110 92" fill="none" className="w-24 h-20 mx-auto" aria-hidden="true">
          <rect x="16" y="16" width="78" height="64" rx="4" fill="#F8F8F8" />
          <rect x="28" y="22" width="54" height="58" rx="3" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
          <rect x="37" y="31" width="12" height="12" rx="1.5" stroke="#4A4A4A" strokeWidth="1.6" />
          <rect x="61" y="31" width="12" height="12" rx="1.5" stroke="#4A4A4A" strokeWidth="1.6" />
          <rect x="37" y="50" width="12" height="12" rx="1.5" stroke="#4A4A4A" strokeWidth="1.6" />
          <rect x="61" y="50" width="12" height="30" rx="1.5" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.6" />
          <line x1="18" y1="80" x2="92" y2="80" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'hidden_fees':
      return (
        <svg viewBox="0 0 110 92" fill="none" className="w-24 h-20 mx-auto" aria-hidden="true">
          <rect x="24" y="14" width="56" height="68" rx="6" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
          <line x1="34" y1="30" x2="68" y2="30" stroke="#4A4A4A" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="34" y1="42" x2="62" y2="42" stroke="#D1D1D1" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="34" y1="54" x2="66" y2="54" stroke="#D1D1D1" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="74" cy="60" r="16" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
          <path d="M74 52V62" stroke="#FF0083" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="74" cy="67" r="1.5" fill="#FF0083" />
        </svg>
      );
    case 'messy_ocr':
      return (
        <svg viewBox="0 0 110 92" fill="none" className="w-24 h-20 mx-auto" aria-hidden="true">
          <g transform="rotate(-4 55 46)">
            <rect x="26" y="14" width="56" height="66" rx="5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <rect x="35" y="26" width="38" height="7" rx="2" fill="#EFEFEF" />
            <rect x="35" y="39" width="30" height="7" rx="2" fill="#14D8B4" fillOpacity="0.3" />
            <rect x="35" y="52" width="36" height="7" rx="2" fill="#EFEFEF" />
            <rect x="35" y="64" width="24" height="7" rx="2" fill="#FF0083" fillOpacity="0.22" />
          </g>
          <path d="M18 46H92" stroke="#14D8B4" strokeWidth="2" strokeDasharray="4 3" strokeLinecap="round" />
        </svg>
      );
    case 'roommate_sublease':
      return (
        <svg viewBox="0 0 110 92" fill="none" className="w-24 h-20 mx-auto" aria-hidden="true">
          <path d="M22 46L55 20L88 46V78H22V46Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="44" cy="52" r="7" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.7" />
          <circle cx="66" cy="52" r="7" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.7" />
          <path d="M34 72C34 65 39 62 44 62C49 62 54 65 54 72" stroke="#4A4A4A" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M56 72C56 65 61 62 66 62C71 62 76 65 76 72" stroke="#4A4A4A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 110 92" fill="none" className="w-24 h-20 mx-auto" aria-hidden="true">
          <rect x="24" y="16" width="62" height="62" rx="8" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" strokeDasharray="5 4" />
          <path d="M55 34V60M42 47H68" stroke="#FF0083" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function WhatsCheckedCircleIcon({ type }: { type: string }) {
  const inner = (() => {
    switch (type) {
      case 'deposit':
        return (
          <g>
            <rect x="28" y="34" width="44" height="32" rx="6" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <path d="M38 34V29C38 23 43 19 50 19C57 19 62 23 62 29V34" stroke="#4A4A4A" strokeWidth="2" />
            <circle cx="50" cy="50" r="6" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.8" />
          </g>
        );
      case 'latefee':
        return (
          <g>
            <circle cx="50" cy="50" r="24" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <path d="M50 35V50L60 56" stroke="#4A4A4A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="50" cy="50" r="2.5" fill="#FF0083" />
          </g>
        );
      case 'renewal':
        return (
          <g>
            <rect x="28" y="30" width="44" height="40" rx="5" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <line x1="28" y1="42" x2="72" y2="42" stroke="#4A4A4A" strokeWidth="1.8" />
            <line x1="40" y1="24" x2="40" y2="34" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
            <line x1="60" y1="24" x2="60" y2="34" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
            <path d="M42 56C44 51 52 50 56 54" stroke="#4A4A4A" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M54 50L57 55L52 56" stroke="#4A4A4A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'entry':
        return (
          <g>
            <rect x="33" y="24" width="34" height="52" rx="3" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <circle cx="59" cy="51" r="3" fill="#14D8B4" stroke="#4A4A4A" strokeWidth="1.4" />
            <line x1="24" y1="76" x2="76" y2="76" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'repairs':
        return (
          <g>
            <path d="M36 66L58 44" stroke="#4A4A4A" strokeWidth="4" strokeLinecap="round" />
            <path d="M56 32C62 30 68 34 69 40L62 42L60 46L54 44C51 39 52 34 56 32Z" fill="#EFEFEF" stroke="#4A4A4A" strokeWidth="1.9" strokeLinejoin="round" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="28" y="26" width="44" height="48" rx="6" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <path d="M38 40H62M38 50H56M38 60H50" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
            <circle cx="66" cy="60" r="8" fill="#14D8B4" />
            <path d="M62.5 60L65 62.5L69.5 57.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
    }
  })();

  return (
    <svg viewBox="0 0 100 100" fill="none" className="w-24 h-24 mx-auto" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#F7F7F7" />
      {inner}
    </svg>
  );
}
