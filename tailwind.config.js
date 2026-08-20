/**
 * Tailwind + NativeWind — tokens portados 1:1 de docs/design-system.md e mockups/animap.css.
 * Nenhuma cor/tamanho "solto": todo valor de UI vem daqui (ou de src/theme/tokens.ts, que espelha estes valores para uso em estilos que exigem valor bruto — gradientes/sombras).
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2E7D32',
          light: '#66BB6A',
          dark: '#1B5E20',
        },
        blue: '#42A5F5',
        purple: '#7E57C2',
        amber: '#FFB300',
        background: '#F7F7F5',
        surface: '#FFFFFF',
        border: '#E5E7EB',
        divider: '#ECECEC',
        text: {
          primary: '#1F2937',
          secondary: '#6B7280',
          disabled: '#9CA3AF',
          inverse: '#FFFFFF',
        },
        success: '#4CAF50',
        warning: '#FB8C00',
        error: '#E53935',
        info: '#2196F3',
        status: {
          street: '#2E7D32',
          lost: '#E53935',
          found: '#42A5F5',
          adoption: '#7E57C2',
          foster: '#FFB300',
          adopted: '#9CA3AF',
        },
      },
      // Grid de 8 (design-system §6). sp-1..sp-8
      spacing: {
        1: '4px',
        2: '8px',
        3: '16px',
        4: '24px',
        5: '32px',
        6: '40px',
        7: '48px',
        8: '64px',
      },
      borderRadius: {
        chip: '999px',
        btn: '16px',
        input: '14px',
        card: '20px',
        sheet: '28px',
        dialog: '24px',
      },
      fontFamily: {
        // Única fonte permitida (design-system §5). Pesos carregados via @expo-google-fonts/inter.
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_700Bold'],
        extrabold: ['Inter_800ExtraBold'],
      },
    },
  },
  plugins: [],
};
