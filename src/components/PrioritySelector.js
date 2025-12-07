import { StyleSheet, View } from 'react-native';
import { Chip, Text } from 'react-native-paper';
import { useColors } from '../hooks/useColors';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: '#4CAF50', icon: 'arrow-down' },
  { value: 'medium', label: 'Medium', color: '#FF9800', icon: 'minus' },
  { value: 'high', label: 'High', color: '#F44336', icon: 'arrow-up' },
  { value: 'urgent', label: 'Urgent', color: '#E91E63', icon: 'alert' }
];

export default function PrioritySelector({ 
  selectedPriority = 'medium', 
  onPriorityChange,
  style,
  label = 'Priority Level'
}) {
  const COLORS = useColors();
  const styles = getStyles(COLORS);
  
  const getPriorityInfo = (priority) => {
    return PRIORITY_OPTIONS.find(p => p.value === priority) || PRIORITY_OPTIONS[1];
  };

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      
      <View style={styles.chipContainer}>
        {PRIORITY_OPTIONS.map((priority) => {
          const isSelected = selectedPriority === priority.value;
          
          return (
            <Chip
              key={priority.value}
              icon={priority.icon}
              selected={isSelected}
              onPress={() => onPriorityChange?.(priority.value)}
              style={[
                styles.chip,
                isSelected && { 
                  backgroundColor: priority.color + '20',
                  borderColor: priority.color,
                  borderWidth: 1
                }
              ]}
              textStyle={[
                styles.chipText,
                isSelected && { color: priority.color, fontWeight: '600' }
              ]}
              mode={isSelected ? 'flat' : 'outlined'}
            >
              {priority.label}
            </Chip>
          );
        })}
      </View>
    </View>
  );
}

export function PriorityBadge({ priority, size = 'small', showLabel = true }) {
  const priorityInfo = PRIORITY_OPTIONS.find(p => p.value === priority) || PRIORITY_OPTIONS[1];
  
  const badgeSize = size === 'large' ? 24 : size === 'medium' ? 20 : 16;
  const textSize = size === 'large' ? 14 : size === 'medium' ? 12 : 10;
  
  return (
    <View style={styles.badgeContainer}>
      <View 
        style={[
          styles.priorityDot, 
          { 
            backgroundColor: priorityInfo.color,
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2
          }
        ]} 
      />
      {showLabel && (
        <Text 
          style={[
            styles.badgeText, 
            { 
              color: priorityInfo.color,
              fontSize: textSize,
              fontWeight: size === 'large' ? '600' : '500'
            }
          ]}
        >
          {priorityInfo.label}
        </Text>
      )}
    </View>
  );
}

export function getPriorityColor(priority) {
  const priorityInfo = PRIORITY_OPTIONS.find(p => p.value === priority);
  return priorityInfo?.color || '#FF9800';
}

export function sortByPriority(assignments) {
  const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
  
  return [...assignments].sort((a, b) => {
    const aPriority = priorityOrder[a.priority] || 2;
    const bPriority = priorityOrder[b.priority] || 2;
    
    // First sort by priority (higher first)
    if (aPriority !== bPriority) {
      return bPriority - aPriority;
    }
    
    // Then by due date (earlier first)
    if (a.due_date && b.due_date) {
      return a.due_date - b.due_date;
    }
    
    // Items with due dates come first
    if (a.due_date && !b.due_date) return -1;
    if (!a.due_date && b.due_date) return 1;
    
    return 0;
  });
}

const getStyles = (COLORS) => StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.strong,
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    marginRight: 4,
    marginBottom: 4,
  },
  chipText: {
    fontSize: 12,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priorityDot: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  badgeText: {
    fontWeight: '500',
  },
});

