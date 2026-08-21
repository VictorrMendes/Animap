import { View, type ViewProps } from 'react-native';

export interface CardProps extends ViewProps {
  children: React.ReactNode;
}

export function Card({ children, className, ...rest }: CardProps) {
  return (
    <View
      className={['rounded-card bg-surface p-4 shadow-sm', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </View>
  );
}
