const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loader } = require("../../../scripts/test-support/load-ts.cjs");

let settleAnimation;
const load = loader({
  react: { useMemo: factory => factory() },
  "react-native-gesture-handler": {
    Gesture: {
      Pan() {
        const gesture = {};
        for (const method of ["enabled", "activeOffsetX", "failOffsetY", "onStart", "onUpdate", "onEnd", "onFinalize"]) {
          gesture[method] = handler => {
            gesture[method] = handler;
            return gesture;
          };
        }
        return gesture;
      },
    },
  },
  "react-native-reanimated": {
    Easing: { quad: null, out: value => value },
    cancelAnimation() {
      const settle = settleAnimation;
      settleAnimation = undefined;
      settle?.(false);
    },
    runOnJS: callback => callback,
    useSharedValue: value => ({ value }),
    withTiming: (value, _options, settle) => {
      settleAnimation = settle;
      return value;
    },
  },
  "@/components/animations/Motion": { useMotionEnabled: () => true },
});
const { useTypeTogglePan } = load("components/useTypeToggleMotion.ts");

function swipeFixture() {
  const commits = [];
  const progress = { value: 0 };
  const selected = { value: 0 };
  const motion = { progress, selected, duration: 145, apply: next => commits.push(next) };
  return { commits, progress, selected, motion };
}

test("the pill and pager track the first drag and update React after settling", () => {
  const { commits, progress, selected, motion } = swipeFixture();
  const pill = useTypeTogglePan(motion, { value: 170 });
  const page = useTypeTogglePan(motion, { value: 360 }, true);

  pill.onStart();
  pill.onUpdate({ translationX: 102 });
  assert.equal(progress.value, 0.6);
  assert.equal(selected.value, 0);
  assert.deepEqual(commits, []);
  pill.onEnd({ velocityX: 0 }, true);
  assert.equal(progress.value, 1);
  assert.deepEqual(commits, []);
  settleAnimation(true);
  assert.deepEqual(commits, [1]);

  page.onStart();
  page.onUpdate({ translationX: 144 });
  assert.equal(progress.value, 0.6);
  assert.equal(selected.value, 1);
  page.onEnd({ velocityX: 0 }, true);
  assert.equal(progress.value, 0);
  assert.deepEqual(commits, [1]);
  settleAnimation(true);
  assert.deepEqual(commits, [1, 0]);
});

test("a cancelled swipe returns to the previously selected page", () => {
  const { commits, progress, selected, motion } = swipeFixture();
  const page = useTypeTogglePan(motion, { value: 360 }, true);
  page.onStart();
  page.onUpdate({ translationX: -260 });
  assert.ok(progress.value > 0.7);
  page.onEnd({ velocityX: 0 }, false);
  page.onFinalize();
  assert.equal(progress.value, 0);
  assert.equal(selected.value, 0);
  assert.deepEqual(commits, []);
});
