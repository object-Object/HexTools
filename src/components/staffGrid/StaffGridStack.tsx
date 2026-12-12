import { Box, Stack, Text } from "@mantine/core";

export interface StaffGridStackProps {
  stack: readonly string[];
}

export default function StaffGridStack({ stack }: StaffGridStackProps) {
  return (
    <Box pos="absolute" top={16} left={16} maw="75%" p="8" bg="#30303050">
      <Stack gap={8} p="8" bg="#30303050">
        {[...stack].reverse().map((iota, index) => (
          // eslint-disable-next-line react-x/no-array-index-key
          <Text key={`${index}-${iota}`}>{iota}</Text>
        ))}
      </Stack>
    </Box>
  );
}
