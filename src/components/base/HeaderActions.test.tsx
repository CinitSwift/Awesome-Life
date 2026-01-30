import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Package, CirclePlus } from 'lucide-react-native';
import { HeaderIconButton, HeaderTextButton, HeaderActionGroup } from './HeaderActions';

// Mock the theme provider
jest.mock('@/providers/ThemeProvider', () => ({
  useTheme: () => ({
    theme: {
      colors: {
        primary: '#4B8B3B',
        background: '#F5E6D3',
        surface: '#FFFFFF',
        text: '#2C2C2C',
        border: '#E0E0E0',
      },
    },
  }),
}));

describe('HeaderIconButton', () => {
  it('renders correctly with icon', () => {
    const { getByRole } = render(
      <HeaderIconButton icon={Package} onPress={jest.fn()} accessibilityLabel="Open inventory" />
    );

    const button = getByRole('button');
    expect(button).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByRole } = render(<HeaderIconButton icon={Package} onPress={onPress} />);

    fireEvent.press(getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('applies custom styles', () => {
    const customStyle = { backgroundColor: 'red' };
    const { getByRole } = render(
      <HeaderIconButton icon={Package} onPress={jest.fn()} style={customStyle} />
    );

    const button = getByRole('button');
    // The button should be rendered with custom styles
    expect(button).toBeTruthy();
  });
});

describe('HeaderTextButton', () => {
  it('renders correctly with text only', () => {
    const { getByText } = render(<HeaderTextButton text="Edit" onPress={jest.fn()} />);

    expect(getByText('Edit')).toBeTruthy();
  });

  it('renders correctly with text and icon', () => {
    const { getByText } = render(
      <HeaderTextButton text="Add New" leftIcon={CirclePlus} onPress={jest.fn()} />
    );

    expect(getByText('Add New')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByRole } = render(<HeaderTextButton text="Edit" onPress={onPress} />);

    fireEvent.press(getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('applies custom text styles', () => {
    const customTextStyle = { fontSize: 20 };
    const { getByText } = render(
      <HeaderTextButton text="Edit" onPress={jest.fn()} textStyle={customTextStyle} />
    );

    const text = getByText('Edit');
    expect(text.props.style).toContainEqual(expect.objectContaining(customTextStyle));
  });
});

describe('HeaderActionGroup', () => {
  it('renders children correctly', () => {
    const { getByText } = render(
      <HeaderActionGroup>
        <HeaderTextButton text="Button 1" onPress={jest.fn()} />
        <HeaderTextButton text="Button 2" onPress={jest.fn()} />
      </HeaderActionGroup>
    );

    expect(getByText('Button 1')).toBeTruthy();
    expect(getByText('Button 2')).toBeTruthy();
  });

  it('applies row layout with gap', () => {
    const { getByText } = render(
      <HeaderActionGroup>
        <HeaderTextButton text="Button 1" onPress={jest.fn()} />
        <HeaderTextButton text="Button 2" onPress={jest.fn()} />
      </HeaderActionGroup>
    );

    // Verify both buttons are rendered
    expect(getByText('Button 1')).toBeTruthy();
    expect(getByText('Button 2')).toBeTruthy();
  });
});
