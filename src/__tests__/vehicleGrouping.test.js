import {
  groupVehicles,
  SECTION_META,
  VEHICLE_SECTION_ORDER,
} from '../utils/groupVehicles';
import { sampleVehicles } from '../utils/sampleVehicles';

describe('groupVehicles (pure dashboard grouping)', () => {
  test('groups vehicles into ordered sections with counts and colours', () => {
    const sections = groupVehicles(sampleVehicles);
    expect(sections.map((s) => s.key)).toEqual(
      VEHICLE_SECTION_ORDER.filter((status) =>
        sampleVehicles.some((v) => v.status === status),
      ),
    );
    sections.forEach((section) => {
      expect(section.title).toBe(SECTION_META[section.status].title);
      expect(section.count).toBe(section.data.length);
      expect(section.accent).toBeTruthy();
      expect(section.data.every((v) => v.status === section.status)).toBe(true);
    });
    expect(sections.reduce((sum, s) => sum + s.count, 0)).toBe(sampleVehicles.length);
  });

  test('hides empty sections', () => {
    const sections = groupVehicles([sampleVehicles[0]]);
    expect(sections).toHaveLength(1);
    expect(sections[0].key).toBe('Moving');
    expect(sections[0].count).toBe(1);
    expect(groupVehicles([])).toEqual([]);
  });

  test('optionally prepends an All Vehicles section', () => {
    const sections = groupVehicles(sampleVehicles, { includeAll: true });
    expect(sections[0].title).toBe('All Vehicles');
    expect(sections[0].count).toBe(sampleVehicles.length);
    expect(sections[0].data).toBe(sampleVehicles);
    expect(groupVehicles([], { includeAll: true })).toEqual([]);
  });

  test('places unknown statuses into Other instead of dropping vehicles', () => {
    const sections = groupVehicles([{ id: 'x', status: 'Unknown' }]);
    expect(sections[0].key).toBe('Other');
    expect(sections[0].count).toBe(1);
  });
});
