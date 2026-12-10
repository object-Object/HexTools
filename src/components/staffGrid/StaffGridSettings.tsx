import {
  Accordion,
  ActionIcon,
  Button,
  InputWrapper,
  Modal,
  SegmentedControl,
  Stack,
  Switch,
  TextInput,
} from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { IconChevronRight, IconSettings } from "@tabler/icons-react";

import { ControlledNumberInput } from "@hextools/react";
import { useRequestDeviceMotionPermission } from "@hextools/react";
import { mod } from "@hextools/renderer";
import { MAX_GRID_ZOOM, MIN_GRID_ZOOM } from "@hextools/renderer/staffGrid";

import type { KeysOfValue } from "../../utils/types";
import {
  staffGridButtonProps,
  type HexToolsGridSettings,
} from "./StaffGrid.lib";
import styles from "./StaffGridSettings.module.css";

export interface StaffGridSettingsProps {
  settings: HexToolsGridSettings;
  onSettingsChange: (value: HexToolsGridSettings) => unknown;
  onResetSettings: () => unknown;
}

export default function StaffGridSettings({
  settings,
  onSettingsChange,
  onResetSettings,
}: StaffGridSettingsProps) {
  const {
    guiScale,
    gridZoom,
    enableZappyPoints,
    zappyVariance,
    ctrlTogglesOffStrokeOrder,
    dotsMode,
    mouseDotsRadius,
    clickingTogglesDrawing,
    zappyOnShake,
    shakeAction,
    enableEditingPatterns,
    autoPatternType,
    showDrawTime,
    evaluatePatterns,
    dynamicResolutionURL,
  } = settings;

  const [opened, { open, close }] = useDisclosure(false);
  const isMobile = useMediaQuery("(max-width: 30em)");

  const {
    canRequestPermission: canRequestMotionPermission,
    requestPermission: requestMotionPermission,
  } = useRequestDeviceMotionPermission();

  const requestMotionPermissionError = !canRequestMotionPermission
    ? "Device motion permission denied :("
    : null;

  function getSetter<T extends keyof HexToolsGridSettings>(
    key: T,
  ): (value: HexToolsGridSettings[T]) => unknown {
    return (value) => {
      onSettingsChange({ ...settings, [key]: value });
    };
  }

  function getSwitchSetter<
    T extends KeysOfValue<HexToolsGridSettings, boolean>,
  >(key: T): (event: React.ChangeEvent<HTMLInputElement>) => unknown {
    const setter = getSetter(key);
    return (event) => {
      setter(event.currentTarget.checked);
    };
  }

  const setGuiScale = getSetter("guiScale");
  const setZappyOnShake = getSetter("zappyOnShake");
  const setShakeAction = getSetter("shakeAction");

  return (
    <>
      <Modal
        opened={opened}
        onClose={close}
        fullScreen={isMobile}
        title="Settings"
        removeScrollProps={{
          allowPinchZoom: true, // Allow pinch to zoom on mobile devices
        }}
      >
        <Stack>
          <Button
            variant="default"
            onClick={(event) =>
              setGuiScale(mod(guiScale - 1 + (event.shiftKey ? -1 : 1), 5) + 1)
            }
          >
            GUI Scale: {guiScale}
          </Button>

          <ControlledNumberInput
            label="Grid Zoom"
            value={gridZoom}
            onChange={getSetter("gridZoom")}
            allowNegative={false}
            min={MIN_GRID_ZOOM}
            max={MAX_GRID_ZOOM}
            step={0.25}
          />

          <Switch
            label="Enable Wobbly Patterns"
            checked={enableZappyPoints}
            onChange={getSwitchSetter("enableZappyPoints")}
          />

          {enableZappyPoints && (
            <Switch
              label="Patterns Wobble On Shake"
              checked={zappyOnShake}
              disabled={!canRequestMotionPermission}
              error={requestMotionPermissionError}
              // eslint-disable-next-line @typescript-eslint/no-misused-promises
              onChange={async (value) => {
                setZappyOnShake(
                  value.currentTarget.checked
                    && (await requestMotionPermission()),
                );
              }}
            />
          )}

          <Switch
            label="Ctrl Toggles Off Stroke Order"
            checked={ctrlTogglesOffStrokeOrder}
            onChange={getSwitchSetter("ctrlTogglesOffStrokeOrder")}
          />

          <Switch
            label="Clicking Toggles Drawing"
            checked={clickingTogglesDrawing}
            onChange={getSwitchSetter("clickingTogglesDrawing")}
          />

          <Switch
            label="Evaluate Patterns"
            checked={evaluatePatterns}
            onChange={(event) =>
              onSettingsChange({
                ...settings,
                evaluatePatterns: event.currentTarget.checked,
                autoPatternType: !event.currentTarget.checked,
                enableEditingPatterns: !event.currentTarget.checked,
              })
            }
          />

          <Switch
            label="Click To Edit Patterns"
            checked={enableEditingPatterns}
            onChange={getSwitchSetter("enableEditingPatterns")}
            disabled={evaluatePatterns || dynamicResolutionURL != null}
          />

          <Switch
            label="Automatically Set Pattern Color"
            checked={autoPatternType}
            onChange={getSwitchSetter("autoPatternType")}
            disabled={evaluatePatterns || dynamicResolutionURL != null}
          />

          <Switch
            label="Show Draw Time"
            checked={showDrawTime}
            onChange={getSwitchSetter("showDrawTime")}
          />

          <InputWrapper
            label="Action On Shake"
            error={requestMotionPermissionError}
            labelElement="div"
          >
            <SegmentedControl
              value={shakeAction}
              disabled={!canRequestMotionPermission}
              // eslint-disable-next-line @typescript-eslint/no-misused-promises
              onChange={async (value) => {
                setShakeAction(
                  value !== "none" && (await requestMotionPermission())
                    ? value
                    : "none",
                );
              }}
              data={[
                { label: "None", value: "none" },
                { label: "Undo", value: "undo" },
                { label: "Clear Grid", value: "clear" },
              ]}
              fullWidth
            />
          </InputWrapper>

          <InputWrapper label="Grid Dots Mode" labelElement="div">
            <SegmentedControl
              value={dotsMode}
              onChange={getSetter("dotsMode")}
              data={[
                { label: "None", value: "none" },
                { label: "Around Mouse", value: "mouse" },
                { label: "Full Grid", value: "all" },
              ]}
              fullWidth
            />
          </InputWrapper>

          <Accordion
            variant="unstyled"
            classNames={{ chevron: styles.chevron }}
            chevron={<IconChevronRight />}
            chevronPosition="left"
          >
            <Accordion.Item value="value">
              <Accordion.Control>Advanced Settings</Accordion.Control>
              <Accordion.Panel>
                {enableZappyPoints && (
                  <ControlledNumberInput
                    label="Pattern Wobbliness"
                    value={zappyVariance}
                    onChange={getSetter("zappyVariance")}
                    allowNegative={false}
                    step={0.1}
                  />
                )}

                {dotsMode === "mouse" && (
                  <ControlledNumberInput
                    label="Mouse Dots Radius"
                    value={mouseDotsRadius}
                    onChange={getSetter("mouseDotsRadius")}
                    allowNegative={false}
                    allowDecimal={false}
                    min={1}
                  />
                )}

                <TextInput
                  label="Dynamic Pattern Resolution URL"
                  description="When set, all drawn patterns are sent to the /resolve endpoint of this URL to determine the pattern's color."
                  placeholder="http://127.0.0.1:8000"
                  value={dynamicResolutionURL ?? ""}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      dynamicResolutionURL: event.currentTarget.value || null,
                      autoPatternType: !event.currentTarget.value,
                      enableEditingPatterns: !event.currentTarget.value,
                    })
                  }
                />

                <Button
                  mt="md"
                  variant="light"
                  color="red"
                  onClick={onResetSettings}
                >
                  Reset All Settings
                </Button>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Stack>
      </Modal>

      <ActionIcon {...staffGridButtonProps} onClick={open}>
        <IconSettings />
      </ActionIcon>
    </>
  );
}
