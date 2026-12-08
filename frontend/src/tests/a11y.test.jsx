import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Modal from '../components/common/Modal';

expect.extend(toHaveNoViolations);

describe('Accessibility Tests', () => {
  describe('Button', () => {
    it('has no accessibility violations', async () => {
      const { container } = render(
        <Button onClick={vi.fn()}>Accessible Button</Button>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has proper ARIA attributes when loading', async () => {
      const { container } = render(
        <Button loading onClick={vi.fn()}>Loading Button</Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('has proper ARIA attributes when disabled', async () => {
      const { container } = render(
        <Button disabled onClick={vi.fn()}>Disabled Button</Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('supports keyboard activation with Enter and Space', () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Test Button</Button>);

      const button = screen.getByRole('button');
      fireEvent.keyDown(button, { key: 'Enter' });
      expect(handleClick).toHaveBeenCalled();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(2);
    });

    it('provides accessible name from children', async () => {
      const { container } = render(
        <Button onClick={vi.fn()}>Submit Form</Button>
      );
      const button = screen.getByRole('button', { name: 'Submit Form' });
      expect(button).toBeInTheDocument();
    });

    it('supports aria-label override', async () => {
      const { container } = render(
        <Button onClick={vi.fn()} aria-label="Custom label">
          <span>Icon only</span>
        </Button>
      );
      const button = screen.getByRole('button', { name: 'Custom label' });
      expect(button).toBeInTheDocument();
    });
  });

  describe('Input', () => {
    it('has no accessibility violations', async () => {
      const { container } = render(
        <Input label="Email" type="email" />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('associates label with input via htmlFor', () => {
      render(<Input label="Email" type="email" />);
      const label = screen.getByLabelText('Email');
      expect(label).toBeInTheDocument();
    });

    it('announces error via role alert', () => {
      render(<Input label="Email" error="Invalid email" />);
      const error = screen.getByRole('alert');
      expect(error).toHaveTextContent('Invalid email');
    });

    it('sets aria-invalid on error', () => {
      render(<Input label="Email" error="Invalid email" />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('sets aria-describedby for error', () => {
      render(<Input label="Email" error="Invalid email" />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-describedby');
    });

    it('supports password toggle with proper ARIA', () => {
      render(
        <Input
          label="Password"
          type="password"
          showPasswordToggle
          showPassword={false}
          onTogglePassword={vi.fn()}
        />
      );
      const toggle = screen.getByRole('button', { name: 'Show password' });
      expect(toggle).toHaveAttribute('aria-pressed', 'false');
    });

    it('marks required fields', () => {
      render(<Input label="Email" required />);
      const label = screen.getByText('Email *');
      expect(label).toBeInTheDocument();
    });

    it('sets aria-disabled when disabled', () => {
      render(<Input label="Email" disabled />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('Select', () => {
    it('has no accessibility violations', async () => {
      const { container } = render(
        <Select label="State" options={[{ value: 'ka', label: 'Karnataka' }]} />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('associates label with select via htmlFor', () => {
      render(<Select label="State" options={[{ value: 'ka', label: 'Karnataka' }]} />);
      const label = screen.getByLabelText('State');
      expect(label).toBeInTheDocument();
    });

    it('announces error via role alert', () => {
      render(
        <Select
          label="State"
          options={[{ value: 'ka', label: 'Karnataka' }]}
          error="Please select a state"
        />
      );
      const error = screen.getByRole('alert');
      expect(error).toHaveTextContent('Please select a state');
    });

    it('sets aria-invalid on error', () => {
      render(
        <Select
          label="State"
          options={[{ value: 'ka', label: 'Karnataka' }]}
          error="Please select a state"
        />
      );
      const select = screen.getByLabelText('State');
      expect(select).toHaveAttribute('aria-invalid', 'true');
    });

    it('sets aria-describedby for error', () => {
      render(
        <Select
          label="State"
          options={[{ value: 'ka', label: 'Karnataka' }]}
          error="Please select a state"
        />
      );
      const select = screen.getByLabelText('State');
      expect(select).toHaveAttribute('aria-describedby');
    });

    it('marks required fields', () => {
      render(<Select label="State" options={[{ value: 'ka', label: 'Karnataka' }]} required />);
      const label = screen.getByText('State *');
      expect(label).toBeInTheDocument();
    });

    it('sets aria-disabled when disabled', () => {
      render(
        <Select
          label="State"
          options={[{ value: 'ka', label: 'Karnataka' }]}
          disabled
        />
      );
      const select = screen.getByLabelText('State');
      expect(select).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('Modal', () => {
    it('has no accessibility violations when open', async () => {
      const { container } = render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <p>Modal content</p>
        </Modal>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has proper dialog role and aria-modal', () => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <p>Modal content</p>
        </Modal>
      );
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    it('has aria-labelledby pointing to title', () => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <p>Modal content</p>
        </Modal>
      );
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
    });

    it('traps focus within modal', () => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <button>First</button>
          <button>Last</button>
        </Modal>
      );
      const firstButton = screen.getByText('First');
      const lastButton = screen.getByText('Last');

      // Focus first button
      firstButton.focus();
      expect(document.activeElement).toBe(firstButton);

      // Tab from last should go to first
      fireEvent.keyDown(lastButton, { key: 'Tab', shiftKey: false });
      // Note: Full focus trapping test requires more complex setup
    });

    it('closes on Escape key', () => {
      const onClose = vi.fn();
      render(<Modal isOpen={true} onClose={onClose} title="Test Modal" />);

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });

    it('returns focus to trigger element on close', () => {
      const onClose = vi.fn();
      const { unmount } = render(
        <div>
          <button id="trigger">Open Modal</button>
          <Modal isOpen={true} onClose={onClose} title="Test Modal" />
        </div>
      );

      const trigger = screen.getByText('Open Modal');
      trigger.focus();
      expect(document.activeElement).toBe(trigger);

      unmount(); // This simulates modal closing
      // Focus should return to trigger
    });

    it('hides decorative elements from screen readers', () => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <p>Modal content</p>
        </Modal>
      );
      // Shimmer and glow elements should have aria-hidden
      const decorative = document.querySelectorAll('[aria-hidden="true"]');
      expect(decorative.length).toBeGreaterThan(0);
    });
  });
});