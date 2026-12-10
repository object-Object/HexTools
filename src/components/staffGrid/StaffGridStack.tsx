import { Stack, Text } from "@mantine/core";

export interface StaffGridStackProps {
  stack: readonly string[];
}

export default function StaffGridStack({ stack }: StaffGridStackProps) {
  return (
    <>
      <Stack
        gap={8}
        pos="absolute"
        top={16}
        left={16}
        maw="75%"
        p="sm"
        bg="#30303087"
        style={{ backgroundClip: "padding-box" }}
      >
        {[...stack].reverse().map((iota, index) => (
          // eslint-disable-next-line react-x/no-array-index-key
          <Text key={`${index}-${iota}`}>{iota}</Text>
        ))}
      </Stack>
    </>
  );
}
