import { useMemo } from 'react';
import { FixedSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import SchemeCard from './SchemeCard';

const VirtualizedSchemeList = ({ schemes, onCheckEligibility, onViewDetails, loadingSchemeId, checkLabel }) => {
  const itemData = useMemo(() => ({
    schemes,
    onCheckEligibility,
    onViewDetails,
    loadingSchemeId,
    checkLabel,
  }), [schemes, onCheckEligibility, onViewDetails, loadingSchemeId, checkLabel]);

  const ItemRenderer = ({ index, style }) => {
    const scheme = schemes[index];
    if (!scheme) return null;

    return (
      <div style={style}>
        <SchemeCard
          scheme={scheme}
          checkLabel={checkLabel}
          loading={loadingSchemeId === scheme._id}
          onCheckEligibility={onCheckEligibility}
          onViewDetails={onViewDetails}
        />
      </div>
    );
  };

  if (schemes.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500 dark:text-gray-400">
        No schemes found.
      </div>
    );
  }

  return (
    <AutoSizer disableHeight>
      {({ width }) => (
        <List
          height={600}
          itemCount={schemes.length}
          itemSize={380}
          itemData={itemData}
          width={width}
          overscanCount={5}
        >
          {ItemRenderer}
        </List>
      )}
    </AutoSizer>
  );
};

export default VirtualizedSchemeList;