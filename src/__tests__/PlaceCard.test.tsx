import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import PlaceCard from '../components/PlaceCard';

const base = {
  rank: 1,
  name: '덕수궁',
  category: '역사관광 · 고궁',
  distance: '숙소에서 0.8km',
  reasons: [],
  added: false,
  addLabel: '담기',
  addedLabel: '담김',
};

const mount = (extra: object, onToggleAdd = jest.fn()) => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    r = ReactTestRenderer.create(
      <PlaceCard {...base} onToggleAdd={onToggleAdd} {...extra} />,
    );
  });
  return r;
};

it('이미 일정에 있는 장소는 안내 문구만 보이고 눌러도 담기지 않는다', () => {
  const onToggleAdd = jest.fn();
  const r = mount({ inScheduleLabel: '일정에 있음' }, onToggleAdd);

  const button = r.root.find(
    n => n.props.accessibilityState?.disabled === true && n.props.onPress,
  );
  expect(button.props.disabled).toBe(true);
  expect(JSON.stringify(r.toJSON())).toContain('일정에 있음');
  expect(JSON.stringify(r.toJSON())).not.toContain('담기');
  expect(onToggleAdd).not.toHaveBeenCalled();
});

it('일정에 없는 장소는 담기 버튼을 보여준다', () => {
  const r = mount({});
  expect(JSON.stringify(r.toJSON())).toContain('담기');
});
