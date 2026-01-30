import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useRef,
  useEffect,
} from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';

interface ToastData {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
  icon?: string;
}

interface ToastContextType {
  showToast: (
    message: string,
    type?: ToastData['type'],
    options?: { duration?: number; icon?: string }
  ) => void;
  hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

interface ToastProviderProps {
  children: ReactNode;
}

/**
 * Toast provider that manages toast notifications throughout the app.
 * Provides cottage-core themed toast messages with animations.
 */
export function ToastProvider({ children }: ToastProviderProps): React.ReactElement {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const hideToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      type: ToastData['type'] = 'info',
      options?: { duration?: number; icon?: string }
    ) => {
      const id = Date.now().toString();
      const duration = options?.duration ?? 3000;

      const newToast: ToastData = {
        id,
        message,
        type,
        duration,
        icon: options?.icon,
      };

      setToasts(prev => [...prev, newToast]);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      <View style={styles.container} pointerEvents="none">
        {toasts.map(toast => (
          <ToastItem key={toast.id} toast={toast} onHide={hideToast} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

interface ToastItemProps {
  toast: ToastData;
  onHide: (id: string) => void;
}

/**
 * Individual toast item with animation
 */
function ToastItem({ toast, onHide }: ToastItemProps): React.ReactElement {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Slide in animation
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Schedule removal after duration (without animation callback)
    const hideTimeout = setTimeout(() => {
      onHide(toast.id);
    }, toast.duration ?? 3000);

    return () => {
      clearTimeout(hideTimeout);
    };
  }, [toast.id, toast.duration, onHide]);

  // Use static styles based on type
  const containerStyle =
    toast.type === 'success'
      ? styles.toastSuccess
      : toast.type === 'error'
        ? styles.toastError
        : styles.toastInfo;

  const textStyle = toast.type === 'info' ? styles.textDark : styles.textLight;

  return (
    <Animated.View
      style={[
        styles.toastItem,
        containerStyle,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={styles.toastContent}>
        {toast.icon && <Text style={[styles.toastIcon, textStyle]}>{toast.icon}</Text>}
        <Text style={[styles.toastText, textStyle]}>{toast.message}</Text>
      </View>
    </Animated.View>
  );
}

/**
 * Hook to access toast context. Must be used within ToastProvider.
 */
export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  toastItem: {
    width: width - 32,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    shadowColor: '#5C4033',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  toastSuccess: {
    backgroundColor: '#8DAA91',
  },
  toastError: {
    backgroundColor: '#D98B8B',
  },
  toastInfo: {
    backgroundColor: '#F7F0E8',
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toastIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  textLight: {
    color: '#FFFBF5',
  },
  textDark: {
    color: '#5C4033',
  },
});
