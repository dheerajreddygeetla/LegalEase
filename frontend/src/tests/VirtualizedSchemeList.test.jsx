import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import VirtualizedSchemeList from '../components/schemes/VirtualizedSchemeList.jsx';
import SchemeCard from '../components/schemes/SchemeCard';

// Mock SchemeCard to simplify testing
vi.mock('../components/schemes/SchemeCard', () => ({
  default: ({ scheme, onCheckEligibility, onViewDetails, loading, checkLabel }) => (
    <div data-testid={`scheme-card-${scheme._id}`} className="scheme-card">
      <h3>{scheme.name}</h3>
      <button
        onClick={() => onCheckEligibility(scheme)}
        disabled={loading}
        data-testid="check-eligibility"
      >
        {checkLabel}
      </button>
      <button onClick={() => onViewDetails(scheme)} data-testid="view-details">
        View Details
      </button>
    </div>
  ),
}));

describe('VirtualizedSchemeList', () => {
  const mockSchemes = [
    { _id: '1', name: 'PM-KISAN', categoryTag: 'Agriculture', financialBenefit: '₹6,000/year' },
    { _id: '2', name: 'PM-JAY', categoryTag: 'Healthcare', financialBenefit: '₹5,00,000 coverage' },
    { _id: '3', name: 'PMMVY', categoryTag: 'Women & Child', financialBenefit: '₹5,000' },
    { _id: '4', name: 'PMAY', categoryTag: 'Housing', financialBenefit: '₹2.67 Lakh subsidy' },
    { _id: '5', name: 'MUDRA', categoryTag: 'Business', financialBenefit: 'Up to ₹10 Lakh' },
  ];

  const mockOnCheckEligibility = vi.fn();
  const mockOnViewDetails = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders scheme cards', () => {
    render(
      <VirtualizedSchemeList
        schemes={mockSchemes}
        onCheckEligibility={mockOnCheckEligibility}
        onViewDetails={mockOnViewDetails}
        checkLabel="Check Eligibility"
      />
    );

    mockSchemes.forEach(scheme => {
      expect(screen.getByTestId(`scheme-card-${scheme._id}`)).toBeInTheDocument();
      expect(screen.getByText(scheme.name)).toBeInTheDocument();
    });
  });

  it('calls onCheckEligibility when button clicked', () => {
    render(
      <VirtualizedSchemeList
        schemes={mockSchemes}
        onCheckEligibility={mockOnCheckEligibility}
        onViewDetails={mockOnViewDetails}
        checkLabel="Check Eligibility"
      />
    );

    const firstCard = screen.getByTestId('scheme-card-1');
    const checkButton = firstCard.querySelector('[data-testid="check-eligibility"]');
    checkButton.click();

    expect(mockOnCheckEligibility).toHaveBeenCalledWith(mockSchemes[0]);
  });

  it('calls onViewDetails when button clicked', () => {
    render(
      <VirtualizedSchemeList
        schemes={mockSchemes}
        onCheckEligibility={mockOnCheckEligibility}
        onViewDetails={mockOnViewDetails}
        checkLabel="Check Eligibility"
      />
    );

    const firstCard = screen.getByTestId('scheme-card-1');
    const viewButton = firstCard.querySelector('[data-testid="view-details"]');
    viewButton.click();

    expect(mockOnViewDetails).toHaveBeenCalledWith(mockSchemes[0]);
  });

  it('shows loading state for specific scheme', () => {
    render(
      <VirtualizedSchemeList
        schemes={mockSchemes}
        onCheckEligibility={mockOnCheckEligibility}
        onViewDetails={mockOnViewDetails}
        loadingSchemeId="1"
        checkLabel="Check Eligibility"
      />
    );

    const firstCard = screen.getByTestId('scheme-card-1');
    const checkButton = firstCard.querySelector('[data-testid="check-eligibility"]');
    expect(checkButton).toBeDisabled();
  });

  it('renders empty state when no schemes', () => {
    render(
      <VirtualizedSchemeList
        schemes={[]}
        onCheckEligibility={mockOnCheckEligibility}
        onViewDetails={mockOnViewDetails}
        checkLabel="Check Eligibility"
      />
    );

    expect(screen.getByText('No schemes found.')).toBeInTheDocument();
  });
});