import { Text } from 'react-native';

/**
 * Ícone Material Symbols Rounded (design-system §9), renderizado por ligadura de texto
 * (ex.: name="home"). A fonte é carregada no root layout como 'MaterialSymbolsRounded'.
 *
 * Limitação conhecida (RN + fonte variável): o eixo FILL não é aplicável via <Text>; os ícones
 * renderizam em contorno. O estado (curtido/ativo) é reforçado por COR — ver design-system §22.
 * Preenchimento sólido fica como otimização futura (bundle de instância estática FILL 1).
 */
export interface IconProps {
  name: string;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color }: IconProps) {
  return (
    <Text
      allowFontScaling={false}
      style={{ fontFamily: 'MaterialSymbolsRounded', fontSize: size, lineHeight: size, color }}
    >
      {name}
    </Text>
  );
}
